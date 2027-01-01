#!/usr/bin/env node
// LOGIN-SESSION EXPIRY (2026-09-07) — a Claude subscription's OAuth login has
// its own ABSOLUTE deadline (claudeAiOauth.refreshTokenExpiresAt) that does
// NOT move when the access token refreshes. Past it the CLI's refresh gets
// invalid_grant, prints "OAuth session expired and could not be refreshed",
// and BLANKS accessToken/refreshToken/expiresAt while keeping the deadline +
// scopes. Until this work VibeSpace only reacted AFTER a dead turn (the pool's
// auth-failure eviction), so the user saw a failure, then it "worked again" on
// another member, and nobody was ever told to re-login.
//
// What this suite pins:
//   §1 the PURE reading (incl. the wiped shape and every 'unknown' path)
//   §2 the harness descriptor exposes it; other harnesses make NO claim
//   §3 pool decisions: dead ⇒ never usable (named), NEAR ⇒ never a switch
//      TARGET, 'expiring' ranks below an equal 'ok' — with negative controls
//      that an 'ok' member is still a target and an 'expiring' member still
//      serves its OWN conversation
//   §4 the warning ladder on a FAKE CLOCK: 24h / 1h / expired, once each,
//      surviving a restart through the persisted ledger, silent after a
//      re-login
//   §5 wiring pins (the 2.355.0 lesson: a pure fix with no staged call site
//      is a fix that never runs while its unit test stays green)
//   §6 §ban-safety: this feature reads files, full stop
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { freePort, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET, anchored } from './scratch.mjs';
import { waitPageTarget } from './cdp-page-target.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 slice (主开发 r10864, lane lg-vault-file): the starts' own temp folder
// B-1279 slice (主开发 r10864, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-login-expiry'); fs.chmodSync(SCRUB_TMP, 0o700);
const CHROME_ENV = driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP });   // B-1279 slice (主开发 r10864, lane lg-vault-file): the six browser starts' one environment
const require = createRequire(import.meta.url);
const { actsOf } = require('./lib/accounts-landed.cjs');   // the doors take an act of the accounts and its landing (src/accounts.js landed)
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const R = (p) => require(path.join(REPO, p));
// lane agent-context-owner-facts (B-7960 a): the items name the expiry in the owner's zone, named — this fixture's instance runs
// in UTC (the pins read the UTC day), never whatever zone the box running the suite is in
R('src/server/owner-facts.js').configure({ setting: (k) => (k === 'instance.timezone' ? 'UTC' : undefined) });

let pass = 0, fail = 0;
const ck = (n, c) => { if (typeof c !== 'boolean') throw new TypeError(`ck: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n); } };

const LE = R('src/login-expiry.js');
const { loginState, loginUsable, loginSwitchTarget, loginRank, loginBlockReason, loginBucketLabel, warnStageFor, reviewWarnings, EXPIRING_MS, NEAR_MS } = LE;
const H = 3600e3, MIN = 60e3;
const NOW = 1788000000000;

// ── §1 the pure reading ──────────────────────────────────────────────────
console.log('— §1 loginState');
const creds = (o) => ({ claudeAiOauth: o });
const LIVE = { accessToken: 'sk-ant-oat-x', refreshToken: 'sk-ant-ort-x', expiresAt: NOW + H, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max', rateLimitTier: 'default_claude_ai' };

ck('ok: a deadline comfortably ahead', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 16 * 24 * H }), NOW).state === 'ok');
{
  const st = loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 17 * H }), NOW);
  ck('expiring: < 24 h left (the measured "refreshed 30 min ago, still 17 h out" shape)', st.state === 'expiring' && st.msLeft === 17 * H);
  ck('...and it reports BOTH clocks separately (login end vs access-token end)', st.refreshExpiresAt === NOW + 17 * H && st.accessExpiresAt === NOW + H);
}
ck('boundary: exactly 24 h out is still ok (< is the rule, never ≤)', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + EXPIRING_MS }), NOW).state === 'ok');
ck('boundary: one ms inside the window is expiring', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + EXPIRING_MS - 1 }), NOW).state === 'expiring');
ck('expired: the deadline has passed while the tokens are still on disk', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW - 1 }), NOW).state === 'expired');
ck('boundary: exactly now is expired, not expiring (msLeft 0 ⇒ nothing left)', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW }), NOW).state === 'expired');
{
  // THE WIPED SHAPE, verbatim from the three members in this state on the
  // measured instance: tokens blanked, deadline + scopes kept.
  const wiped = creds({ accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: NOW - 4 * H, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max', rateLimitTier: 'default_claude_ai' });
  const st = loginState(wiped, NOW);
  ck('logged-out: the CLI-wiped shape is recognised as a LOGIN state, not as garbage', st.state === 'logged-out' && st.refreshExpiresAt === NOW - 4 * H);
}
ck('unknown: an empty object (what a Console /login wipe writes) makes NO claim', loginState({}, NOW).state === 'unknown');
ck('unknown: null / a string / an array never throw and never claim', loginState(null, NOW).state === 'unknown' && loginState('x', NOW).state === 'unknown' && loginState([], NOW).state === 'unknown');
ck('unknown: tokens present but NO deadline is unknown, never ok', loginState(creds({ accessToken: 'a', refreshToken: 'r', expiresAt: NOW + H }), NOW).state === 'unknown');
ck('unknown: a non-finite deadline is unknown, never ok', loginState(creds({ ...LIVE, refreshTokenExpiresAt: 'soon' }), NOW).state === 'unknown' && loginState(creds({ ...LIVE, refreshTokenExpiresAt: NaN }), NOW).state === 'unknown');
ck('unknown: a blank oauth record with NO residue is unknown (nothing was wiped — nothing was ever there)', loginState(creds({ accessToken: '', refreshToken: '' }), NOW).state === 'unknown');
ck('the INNER object is accepted too (callers holding claudeAiOauth directly)', loginState({ ...LIVE, refreshTokenExpiresAt: NOW + 5 * 24 * H }, NOW).state === 'ok');
ck('every state carries the same four keys (no shape drift between branches)', verdictOf([
  loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 9 * 24 * H }), NOW), loginState({}, NOW),
  loginState(creds({ accessToken: '', refreshTokenExpiresAt: NOW - H, scopes: ['x'] }), NOW), loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW - H }), NOW),
].every((s) => ['state', 'refreshExpiresAt', 'accessExpiresAt', 'msLeft'].every((k) => k in s))));

// ── THE USAGE BEARER LAW BY SHAPE (lane pool-silent-members acceptance r4, the blocker — repro/accept-r3/
// skeptic-r3a-bearer-law-login.mjs): r3 told a long-lived token by its prefix (/^sk-ant-oat\d{2}-/), and the access token
// EVERY `claude login` writes carries it too (sk-ant-oat01-… beside an sk-ant-ort01-… refresh token) — every real login read
// as long-lived; this suite's LIVE fixture ('sk-ant-oat-x', no digits) slipped past. A long-lived token is an access token
// with NO refresh token beside it. The fixtures carry the vendor's REAL shapes, FAKE tokens built at runtime
console.log('— §1a the usage bearer law, by shape');
{
  const OAT = ['sk', 'ant', 'oat01'].join('-'), ORT = ['sk', 'ant', 'ort01'].join('-');
  const loginRec = { accessToken: `${OAT}-FAKE-login-${'a'.repeat(40)}`, refreshToken: `${ORT}-FAKE-login-r`, expiresAt: Date.now() + 8 * H, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' };
  const setupRec = { accessToken: `${OAT}-FAKE-setup-${'b'.repeat(40)}`, expiresAt: Date.now() + 300 * 24 * H, scopes: ['user:inference'], subscriptionType: 'max' };
  const shapes = (le, AM) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-bearer-shape-'));
    try {
      const am = new AM({ dataDir: dir, platform: 'linux' });
      const put = (name, rec) => { const id = am.createSubscription({ name }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: rec }), { mode: 0o600 }); return id; };
      const l = put('acct-000000000100', loginRec), s = put('acct-000000000101', setupRec);
      return { loginOk: le.usageBearerOk(loginRec), loginTok: am.usageToken(l) === loginRec.accessToken, loginRef: am.usageTokenRefusal(l), setupOk: le.usageBearerOk(setupRec), setupTok: am.usageToken(s), setupRef: am.usageTokenRefusal(s) };
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  };
  const LOGIN_LEG = 'THE BEARER LAW BY SHAPE: a claude login (an sk-ant-oat01- access token WITH its sk-ant-ort01- refresh token beside it) IS a usage bearer — usageBearerOk true, accounts.usageToken hands its access token, no refusal';
  const SETUP_LEG = 'THE BEARER LAW BY SHAPE: a claude setup-token (an sk-ant-oat01- access token, NO refresh token) is never one — usageBearerOk false, usageToken null, refused BY NAME «long-lived»';
  const loginHolds = (g) => g.loginOk === true && g.loginTok === true && g.loginRef === null;
  const setupHolds = (g) => g.setupOk === false && g.setupTok === null && g.setupRef === 'long-lived';
  const g = shapes(LE, R('src/accounts.js').AccountManager);
  ck(LOGIN_LEG, verdictOf(loginHolds(g)));
  ck(SETUP_LEG, verdictOf(setupHolds(g)));
  // RED CONTROL: r3's prefix rule planted back into a copy of login-expiry (the accounts store re-required on it) — the
  // LOGIN leg goes red by name, the setup leg stays green (the prefix rule refused both)
  const lePath = require.resolve(path.join(REPO, 'src/login-expiry.js')), accPath = require.resolve(path.join(REPO, 'src/accounts.js'));
  const leSrc = fs.readFileSync(lePath, 'utf8');
  const anchor = "function usageBearerOk(o) { return !!o && typeof o === 'object' && typeof o.accessToken === 'string' && o.accessToken !== '' && !!o.refreshToken; }";
  ck('§1a RED control: the shape rule anchor is present', verdictOf(leSrc.includes(anchor)));
  if (leSrc.includes(anchor)) {
    const Module = require('node:module');
    const m = new Module(lePath, null); m.filename = lePath; m.paths = Module._nodeModulePaths(path.dirname(lePath));
    m._compile(leSrc.replace(anchor, "function usageBearerOk(o) { const t = o && typeof o === 'object' ? o.accessToken : o; return typeof t === 'string' && t !== '' && !/^sk-ant-oat\\d{2}-/.test(t); }"), lePath);
    m.loaded = true;
    const keepLe = require.cache[lePath], keepAcc = require.cache[accPath];
    let r = null;
    try { require.cache[lePath] = m; delete require.cache[accPath]; r = shapes(m.exports, require(accPath).AccountManager); } finally { require.cache[lePath] = keepLe; require.cache[accPath] = keepAcc; }
    const red = [[LOGIN_LEG, loginHolds(r)], [SETUP_LEG, setupHolds(r)]].filter(([, held]) => !held).map(([n]) => n);
    console.log('    prefix rule planted back: red = ' + JSON.stringify(red.map((n) => n.slice(0, 48))) + ' ' + JSON.stringify({ loginOk: r.loginOk, loginTok: r.loginTok, loginRef: r.loginRef }));
    ck('§1a RED control: with the prefix rule planted back the LOGIN leg is red by name (usageToken null, refused «long-lived») — and only it', red.length === 1 && red[0] === LOGIN_LEG);
  }
}

console.log('— §1b predicates');
const stFor = (msLeft) => loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + msLeft }), NOW);
ck('usable: ok / expiring / near / UNKNOWN all serve; expired + logged-out do not', verdictOf([
  loginUsable(stFor(9 * 24 * H)), loginUsable(stFor(3 * H)), loginUsable(stFor(5 * MIN)), loginUsable(loginState({}, NOW)),
  !loginUsable(stFor(-H)), !loginUsable(loginState(creds({ accessToken: '', refreshTokenExpiresAt: NOW - H, scopes: ['x'] }), NOW)),
].every(Boolean)));
ck('switch target: ok yes, expiring-but-far yes, inside the 30-min NEAR window NO, dead NO', gateOf(loginSwitchTarget(stFor(9 * 24 * H))) && gateOf(loginSwitchTarget(stFor(3 * H))) && !loginSwitchTarget(stFor(NEAR_MS - MIN)) && !loginSwitchTarget(stFor(-H)));
ck('switch target: UNKNOWN is a target (no claim never blocks)', loginSwitchTarget(loginState({}, NOW)) === true);
ck('rank: ok/unknown 0 < expiring 1 < near 2 < dead 3', loginRank(stFor(9 * 24 * H)) === 0 && loginRank(loginState({}, NOW)) === 0 && loginRank(stFor(3 * H)) === 1 && loginRank(stFor(10 * MIN)) === 2 && loginRank(stFor(-H)) === 3);
ck('block reason NAMES the bucket (SPEAK rule) and is null when there is nothing to say', loginBlockReason(stFor(-H)) === 'login-expired'
  && loginBlockReason(loginState(creds({ accessToken: '', refreshTokenExpiresAt: NOW - H, scopes: ['x'] }), NOW)) === 'login-signed-out'
  && loginBlockReason(stFor(10 * MIN)) === 'login-near-expiry' && loginBlockReason(stFor(9 * 24 * H)) === null);
ck('bucket label reads like a bucket, not like a quota percentage', loginBucketLabel(stFor(-H)) === 'login expired' && loginBucketLabel(stFor(17 * H)) === 'login expires in 17 h');

// ── §2 the harness descriptor ────────────────────────────────────────────
console.log('— §2 harness descriptor');
{
  const { HARNESSES, chatHarnessIds } = R('src/harnesses/index.js');
  const claude = HARNESSES.claude;
  ck('claude.creds declares loginState (the descriptor exposes it — accounts.js never reads the file itself)', typeof claude.creds.loginState === 'function');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-login-'));
  ck('an EMPTY dir answers unknown and never throws', claude.creds.loginState(dir, NOW).state === 'unknown');
  fs.writeFileSync(path.join(dir, '.credentials.json'), '{not json');
  ck('an UNREADABLE creds file answers unknown (never a fabricated ok)', claude.creds.loginState(dir, NOW).state === 'unknown');
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 3 * H })));
  ck('a real dir reads through to the pure decision', claude.creds.loginState(dir, NOW).state === 'expiring');
  // The descriptor is also the parseAuth source — the two answers about the
  // SAME file must not contradict each other for the wiped shape.
  fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify(creds({ accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: NOW - H, scopes: ['user:inference'] })));
  ck('wiped dir: parseAuth says not-logged-in AND loginState says logged-out (one file, two consistent answers)', claude.creds.parseAuth(dir).loggedIn === false && claude.creds.loginState(dir, NOW).state === 'logged-out');
  fs.rmSync(dir, { recursive: true, force: true });
  const others = chatHarnessIds().filter((id) => id !== 'claude');
  ck(`other harnesses make NO claim (${others.join(',') || 'none'}) — an absent reader is honest, a fabricated 'ok' is not`,
    verdictOf(others.every((id) => !HARNESSES[id].creds || typeof HARNESSES[id].creds.loginState !== 'function')));
}

// ── §3 pool decisions ────────────────────────────────────────────────────
console.log('— §3 pool decisions');
{
  const { decidePoolSwitch, rankPoolMembers, poolBlockedNotice } = R('src/account-pool-auto.js');
  const S = 1788000000; // unix SECONDS clock for the pool module
  const D = 86400;
  const healthy = { fiveHour: { utilization: 0.1, resetsAt: S + 1800 }, sevenDay: { utilization: 0.1, resetsAt: S + 5 * D }, scopedWeekly: [] };
  const spent = { fiveHour: { utilization: 0.99, resetsAt: S + 1800 }, sevenDay: { utilization: 0.99, resetsAt: S + 5 * D }, scopedWeekly: [] };
  const members = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];
  const L = { ok: { state: 'ok', msLeft: 9 * 24 * H, refreshExpiresAt: NOW + 9 * 24 * H },
    expiring: { state: 'expiring', msLeft: 6 * H, refreshExpiresAt: NOW + 6 * H },
    near: { state: 'expiring', msLeft: 10 * MIN, refreshExpiresAt: NOW + 10 * MIN },
    expired: { state: 'expired', msLeft: -H, refreshExpiresAt: NOW - H },
    out: { state: 'logged-out', msLeft: -4 * H, refreshExpiresAt: NOW - 4 * H },
    unknown: { state: 'unknown', msLeft: null, refreshExpiresAt: null } };
  const dec = (caches, logins, opts = {}) => decidePoolSwitch({
    currentId: 'a', members, nowSec: S, explain: true,
    readCache: (id) => caches[id] ?? null,
    ...(logins ? { readLogin: (id) => logins[id] ?? L.unknown } : {}),
    ...opts,
  });

  // NEGATIVE CONTROL FIRST: with no login input at all, the decision is the
  // one this codebase already shipped — the new input can never change a
  // harness that cannot answer it.
  const base = dec({ a: spent, b: healthy, c: healthy }, null);
  ck('NEGATIVE CONTROL: no readLogin ⇒ byte-identical old behaviour (switch away from the spent member)', base.to === 'b' && base.reason === 'exhausted');
  ck('NEGATIVE CONTROL: all-unknown logins decide exactly like no readLogin at all',
    JSON.stringify(dec({ a: spent, b: healthy, c: healthy }, { a: L.unknown, b: L.unknown, c: L.unknown })) === JSON.stringify(base));

  // dead member ⇒ never a candidate, and the refusal is NAMED
  const d1 = dec({ a: spent, b: healthy, c: healthy }, { a: L.ok, b: L.expired, c: L.out });
  ck('dead logins are never candidates, whatever their quota says', d1.to === null);
  ck('...and the refusal is NAMED (all-logins-expired ≠ no-members: the fix is re-login, not waiting for a reset)', d1.reason === 'all-logins-expired');
  ck('...and it names WHICH members and in which state (SPEAK rule)', (d1.loginBlocked || []).map((m) => `${m.name}:${m.state}`).sort().join() === 'B:expired,C:logged-out');

  // NEAR window: usable, but never a switch TARGET
  const d2 = dec({ a: spent, b: healthy, c: healthy }, { a: L.ok, b: L.near, c: L.ok });
  ck('a member 10 min from its login deadline is never a switch TARGET (the conversation would just die again)', d2.to === 'c');
  ck('NEGATIVE CONTROL: the SAME member with a healthy login IS the target', dec({ a: spent, b: healthy, c: null }, { a: L.ok, b: L.ok, c: L.ok }).to === 'b');

  // NEGATIVE CONTROL: an 'expiring' member still serves its OWN conversation
  const d3 = dec({ a: healthy, b: healthy, c: healthy }, { a: L.expiring, b: L.ok, c: L.ok });
  ck("NEGATIVE CONTROL: an 'expiring' CURRENT member is left alone — it still serves its own conversation", d3.to === null && d3.reason === 'healthy');
  const d3p = dec({ a: healthy, b: healthy, c: healthy }, { a: L.expiring, b: L.ok, c: L.ok }, { proactive: true, hot: true });
  ck('NEGATIVE CONTROL: not even a hot/proactive pool evicts it for the login alone (deadlines are equal ⇒ no EDF gain)', d3p.to === null);

  // ranking: expiring below an EQUAL ok
  {
    // b and c: identical caches ⇒ identical deadline + identical remaining.
    // Only the login separates them.
    const r = rankPoolMembers({ members: [{ id: 'b', name: 'B' }, { id: 'c', name: 'C' }], readCache: () => healthy, nowSec: S, readLogin: (id) => (id === 'b' ? L.expiring : L.ok) });
    ck("ranking: an 'expiring' member ranks BELOW an equal 'ok' one (last tiebreak only)", r.map((x) => x.id).join() === 'c,b');
    const flipped = rankPoolMembers({ members: [{ id: 'c', name: 'C' }, { id: 'b', name: 'B' }], readCache: () => healthy, nowSec: S, readLogin: (id) => (id === 'b' ? L.expiring : L.ok) });
    ck('...independently of the input order (it is a comparator, not luck)', flipped.map((x) => x.id).join() === 'c,b');
    const noLogin = rankPoolMembers({ members: [{ id: 'b' }, { id: 'c' }], readCache: () => healthy, nowSec: S });
    ck('NEGATIVE CONTROL: with no login input the ranking keeps its stable member order', noLogin.map((x) => x.id).join() === 'b,c');
    const sealed = rankPoolMembers({ members, readCache: () => healthy, nowSec: S, readLogin: (id) => ({ a: L.ok, b: L.near, c: L.expired })[id] });
    ck('sealed orders (executed by the DEVICE hours later) carry neither dead nor near-expiry members', sealed.map((x) => x.id).join() === 'a');
  }
  // ranking must NOT reorder members the quota rules separate
  {
    const soonest = { ...healthy, sevenDay: { utilization: 0.1, resetsAt: S + 1 * D } };
    const r = rankPoolMembers({ members: [{ id: 'b', name: 'B' }, { id: 'c', name: 'C' }], readCache: (id) => (id === 'b' ? soonest : healthy), nowSec: S, readLogin: (id) => (id === 'b' ? L.expiring : L.ok) });
    ck('the login tiebreak NEVER outranks EDF: the sooner deadline still wins even while expiring', r[0].id === 'b');
  }

  // the CURRENT member's dead login forces an escape, with the login named
  const d4 = dec({ a: healthy, b: healthy, c: healthy }, { a: L.expired, b: L.ok, c: L.ok });
  ck("a CURRENT member whose login died must be left even while its quota cache reads healthy", d4.to === 'b' || d4.to === 'c');
  ck('...and the move says WHY (reason login-expired, not "exhausted")', d4.reason === 'login-expired');
  const d5 = dec({ a: null, b: healthy, c: healthy }, { a: L.out, b: L.ok, c: L.ok });
  ck('...even with NO quota data at all for it: a dead login is a fact, not ignorance (the no-data hold does not apply)', gateOf(d5.to) && d5.reason === 'login-expired');
  ck('NEGATIVE CONTROL: no-data + a HEALTHY login still holds (unchanged)', dec({ a: null, b: healthy, c: healthy }, { a: L.ok, b: L.ok, c: L.ok }).reason === 'no-data');
  const d6 = dec({ a: healthy, b: healthy, c: healthy }, { a: L.expired, b: L.expired, c: L.out });
  // ROUND 3: the current member's dead login is its OWN named output. It used
  // to ride in `deadBuckets`, where the notice rendered it as a spent quota
  // bucket — see §3d, which asserts the sentence itself.
  ck('current dead + every other dead ⇒ named, never a silent null', d6.to === null && d6.reason === 'all-logins-expired' && d6.fromLogin === 'login session expired');
  ck("...and the QUOTA arrays stay a quota sentence (a login is not a spent bucket)", verdictOf((d6.deadBuckets || []).every((b) => !/login/i.test(b))));

  // ── ROUND 2 (adversarial verifier): the login gate may not claim a wall it
  // did not build, and it may not pin a conversation to a member that is
  // ALREADY dead. Both were reproduced against the pure function first.
  console.log('— §3b round 2: which wall, and the escape scraps');
  const spent5 = { fiveHour: { utilization: 0.999, resetsAt: S + 3600 }, sevenDay: { utilization: 0.1, resetsAt: S + 5 * D }, scopedWeekly: [] };
  const soft5 = { fiveHour: { utilization: 0.93, resetsAt: S + 1800 }, sevenDay: { utilization: 0.1, resetsAt: S + 5 * D }, scopedWeekly: [] };
  const m4 = [{ id: 'a', name: 'Account R1' }, { id: 'q1', name: 'Account Q1' }, { id: 'q2', name: 'Account Q2' }, { id: 'x', name: 'X' }];
  const dec4 = (caches, logins, opts = {}) => decidePoolSwitch({
    currentId: 'a', members: m4, nowSec: S, explain: true,
    readCache: (id) => caches[id] ?? null,
    ...(logins ? { readLogin: (id) => logins[id] ?? L.unknown } : {}),
    ...opts,
  });

  // FINDING 2: one login-blocked member used to outrank any number of
  // quota-dead ones, so the engine asserted "every other member's login has
  // expired" and dropped the bucket sentence — sending the user to re-login
  // accounts whose logins were fine.
  {
    const mixed = dec4({ a: spent5, q1: spent5, q2: spent5, x: healthy }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.expired });
    ck("QUOTA emptied the list + ONE dead login ⇒ 'no-members', not 'all-logins-expired' (the wall is quota)", mixed.to === null && mixed.reason === 'no-members');
    ck('...and the quota buckets are still named (round 1 suppressed them under the login branch)', gateOf((mixed.deadBuckets || []).includes('5h 0%')) && verdictOf((mixed.liveBuckets || []).includes('7d 90%')));
    ck('...while the login-blocked member is STILL carried, so the notice can say both halves', (mixed.loginBlocked || []).map((m) => `${m.name}:${m.state}`).join() === 'X:expired');
    const pure = dec4({ a: spent5, q1: healthy, q2: healthy, x: healthy }, { a: L.ok, q1: L.expired, q2: L.out, x: L.out });
    ck("NEGATIVE CONTROL: when the login gate is the ONLY thing that emptied the list it still says 'all-logins-expired'", pure.to === null && pure.reason === 'all-logins-expired' && (pure.loginBlocked || []).length === 3);
    const none4 = dec4({ a: spent5, q1: spent5, q2: spent5, x: spent5 }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.ok });
    ck("NEGATIVE CONTROL: no login blocked at all ⇒ the old 'no-members' with no loginBlocked field", none4.reason === 'no-members' && none4.loginBlocked === undefined);
    // The per-member phrasing the notice uses: round 1 said "expired or is
    // about to" over a list that mixes three different facts.
    const { loginBlockedText } = LE;
    ck('each blocked member states its OWN fact (expired / signed out / expires in <t>), never one sentence over all three)',
      loginBlockedText([{ name: 'A', state: 'expired', msLeft: -H }, { name: 'B', state: 'logged-out', msLeft: null }, { name: 'C', state: 'expiring', msLeft: 20 * MIN }])
      === 'A (login expired), B (signed out), C (login expires in 20 min)');
  }

  // FINDING 3: the NEAR window is a rule about VOLUNTARY moves. Round 1 made
  // it a hard filter on the ESCAPE path too, so a hard-dead current member
  // with one quota-perfect (but 20-min-login) candidate refused to move at
  // all — strictly worse than the shipped behaviour.
  {
    const caches = { a: spent5, q1: spent5, q2: spent5, x: healthy };
    const shipped = dec4(caches, null);
    ck('SHIPPED BEHAVIOUR (no readLogin): a hard-dead current member escapes onto the only healthy candidate', shipped.to === 'x' && shipped.reason === 'exhausted');
    const scraps = dec4(caches, { a: L.ok, q1: L.ok, q2: L.ok, x: L.near });
    ck('hard-dead current + only a NEAR candidate ⇒ STILL MOVES (20 min of login beats zero)', scraps.to === 'x' && scraps.toRemaining === shipped.toRemaining);
    ck('...and says what it landed on, so the notice can demand the re-login', gateOf(scraps.toLoginNear) && scraps.toLoginNear.id === 'x' && scraps.toLoginNear.msLeft === 10 * MIN);
    ck('...keeping the reason that says why we LEFT (it gates the dwell-belt exemption)', scraps.reason === 'exhausted');
    const deadCur = dec4({ a: null, q1: spent5, q2: spent5, x: healthy }, { a: L.expired, q1: L.ok, q2: L.ok, x: L.near });
    ck("...and a login-expired escape onto a scrap keeps reason 'login-expired' (a new reason string would have lost its 180s exemption)", deadCur.to === 'x' && deadCur.reason === 'login-expired' && !!deadCur.toLoginNear);
    // NEGATIVE CONTROLS — the NEAR bar is intact everywhere it was designed for
    ck('NEGATIVE CONTROL: a healthy candidate always beats the NEAR one (scraps are LAST resort, never a preference)',
      dec4({ a: spent5, q1: spent5, q2: healthy, x: healthy }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.near }).to === 'q2');
    const softOnly = dec4({ a: soft5, q1: spent5, q2: spent5, x: healthy }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.near }, { hot: true });
    ck('NEGATIVE CONTROL: a merely SOFT-exhausted current member never takes a scrap (that move is voluntary)', softOnly.to === null);
    ck('NEGATIVE CONTROL: a proactive/EDF move never takes a scrap either',
      dec4({ a: healthy, q1: spent5, q2: spent5, x: { ...healthy, sevenDay: { utilization: 0.1, resetsAt: S + 1 * D } } }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.near }, { proactive: true, hot: true }).to === null);
    ck('NEGATIVE CONTROL: sealed orders (the DEVICE executes them hours later) still carry no NEAR member',
      verdictOf(rankPoolMembers({ members: m4, readCache: () => healthy, nowSec: S, readLogin: (id) => (id === 'x' ? L.near : L.ok) }).every((r) => r.id !== 'x')));
    ck('NEGATIVE CONTROL: a NEAR member that is ALSO quota-dead is not a scrap (quota is a real wall of its own)',
      dec4({ a: spent5, q1: spent5, q2: spent5, x: spent5 }, { a: L.ok, q1: L.ok, q2: L.ok, x: L.near }).to === null);
    ck('NEGATIVE CONTROL: with no readLogin the scraps machinery cannot exist (no toLoginNear on any old decision)', shipped.toLoginNear === undefined);
  }

  // ── §3d ROUND 3: the SENTENCE, not just the decision object ─────────────
  // The hourly "this pool is stuck" notice was composed inline in the engine,
  // so every test ever written asserted the decision behind it and none the
  // string a user reads. In the branch where the wall is the CURRENT member's
  // dead login (never in `loginBlocked` — that list skips the current member
  // BY CONSTRUCTION) the login was smuggled through `deadBuckets`, so the
  // notice said "spent: login signed out … until a window resets, you add a
  // member, or you move them off the pool": a quota remedy for a wall that
  // does not heal on a timer, and the one account the user had to act on was
  // the only one the notice could not name. Repeats once per hour, per pool.
  console.log('— §3d round 3: the notice a stuck pool actually prints');
  {
    const say = (d, currentName = 'Account R1') => poolBlockedNotice(d, { poolName: 'P', currentName });
    const m2 = [{ id: 'a', name: 'Account R1' }, { id: 'q1', name: 'Account Q1' }];
    const dec2 = (caches, logins, ms = m2) => decidePoolSwitch({
      currentId: 'a', members: ms, nowSec: S, explain: true,
      readCache: (id) => caches[id] ?? null,
      ...(logins ? { readLogin: (id) => logins[id] ?? L.unknown } : {}),
    });
    // (a) the verifier's first reproduction: current login expired, the other
    // member quota-dead. The current member's own quota is PERFECT.
    const a1 = dec2({ a: healthy, q1: spent5 }, { a: L.expired, q1: L.ok });
    const s1 = say(a1);
    ck('(a) current login expired + a quota-dead sibling ⇒ still a blocked notice', a1.to === null && verdictOf(s1.startsWith('Pool "P": ')));
    ck('...it NAMES the account the user must act on', gateOf(s1.includes('Account R1')) && verdictOf(/Re-login Account R1 in Manage Agents\./.test(s1)));
    ck('...it says the LOGIN died, not that a quota bucket is spent', gateOf(s1.includes("Account R1's login session expired")) && !/spent: login/.test(s1));
    ck('...and it never prescribes the quota remedy for a wall that no window can clear', !/until a window resets/.test(s1) && !/out of quota/.test(s1));
    ck('...nor claims a quota fact about a member sitting at 90% (the buckets are simply not the wall)', !/still available/.test(s1));
    // (b) the wiped shape with no usage cache at all
    const s2 = say(dec2({ a: null, q1: spent5 }, { a: L.out, q1: L.ok }));
    ck('(b) a SIGNED-OUT current member with no usage data says signed out + re-login', gateOf(s2.includes("Account R1's login is signed out")) && gateOf(/Re-login Account R1 in Manage Agents\./.test(s2)) && !/window resets/.test(s2));
    // (c) the pool has no other member at all
    const s3 = say(dec2({ a: healthy }, { a: L.expired }, [{ id: 'a', name: 'Account R1' }]));
    ck('(c) a one-member pool whose login died gets the same honest sentence', gateOf(s3.includes("Account R1's login session expired")) && gateOf(/Re-login Account R1 in Manage Agents\./.test(s3)) && !/spent: login/.test(s3));
    // (d) BOTH walls on the current member: the quota fact is a side note, and
    // it is only said when it is true.
    const s4 = say(dec2({ a: spent5, q1: spent5 }, { a: L.expired, q1: L.ok }));
    ck('(d) when the current member is ALSO out of quota, the login leads and the quota rides along', gateOf(/login session expired/.test(s4)) && verdictOf(/its quota is also spent: 5h 0%/.test(s4)));
    // (e) MIXED: the current login died AND another member needs a re-login —
    // `why` is about the current member here, so the others must still be
    // named or the only notice that mentions them drops them.
    const s5 = say(dec2({ a: healthy, q1: healthy }, { a: L.expired, q1: L.out }));
    ck('(e) a sibling that ALSO needs a re-login is still named when the current login is the headline', gateOf(/Also needing a re-login: Account Q1 \(signed out\)\./.test(s5)) && verdictOf(/Account R1's login session expired/.test(s5)));

    // NEGATIVE CONTROLS — every sentence that was already right stays right.
    const quotaOnly = say(dec2({ a: spent5, q1: spent5 }, null));
    ck('NEGATIVE CONTROL: a pure QUOTA wall keeps the shipped sentence verbatim',
      // (lane pool-silent-members R2: the sibling that is ALSO out of quota is NAMED with its spent bucket — it used to be a count)
      quotaOnly === `Pool "P": no member can serve it — Account R1 is spent: 5h 0% (still available: 7d 90%). Out of quota: Account Q1 (5h 0% until ${new Date((S + 3600) * 1000).toISOString().slice(11, 19)}Z). Conversations on it will hit a limit until a window resets, you add a member, or you move them off the pool.`, quotaOnly);
    const otherLogins = say(dec2({ a: spent5, q1: healthy }, { a: L.ok, q1: L.expired }));
    ck("NEGATIVE CONTROL: 'all-logins-expired' with a HEALTHY current login is unchanged (round 2's sentence)",
      otherLogins === 'Pool "P": no member can take it — Account Q1 (login expired). Re-login those accounts in Manage Agents.');
    ck('NEGATIVE CONTROL: ...and it does not drag the current member into a wall it is not part of', !/Account R1/.test(otherLogins));
    const m3 = [...m2, { id: 'x', name: 'X' }];
    const mixedQuota = say(dec2({ a: spent5, q1: spent5, x: healthy }, { a: L.ok, q1: L.ok, x: L.expired }, m3));
    ck("NEGATIVE CONTROL: the round-2 MIXED wall (quota emptied the list, one login also dead) still says both halves",
      gateOf(/spent: 5h 0%/.test(mixedQuota)) && gateOf(/Also needing a re-login: X \(login expired\)\./.test(mixedQuota)) && verdictOf(/until a window resets/.test(mixedQuota)));
    ck('NEGATIVE CONTROL: a current member with a HEALTHY login never gets the fromLogin clause',
      dec2({ a: spent5, q1: spent5 }, { a: L.ok, q1: L.ok }).fromLogin === undefined);
    ck('NEGATIVE CONTROL: with no readLogin at all the field cannot exist (old behaviour is byte-identical)',
      dec2({ a: spent5, q1: spent5 }, null).fromLogin === undefined);
    // 'stuck' keeps its "the best other member is at N%" clause — that number
    // is an argument for waiting, which is meaningless under a login wall.
    const stuck = { reason: 'stuck', to: null, fromRemaining: 0, bestRemaining: 3, deadBuckets: ['5h 0%'], liveBuckets: [] };
    ck("NEGATIVE CONTROL: a 'stuck' quota notice still quotes the best other member", verdictOf(/ The best other member is at 3%\./.test(say(stuck))));
    ck('...and that clause is suppressed under a login wall, where waiting is not the fix', !/best other member/.test(say({ ...stuck, fromLogin: 'login session expired' })));
  }
}

// ── §3c a POOL ROW's login summary — over the members it can actually route
// to (round-2 verifier, measured against this instance's own store shape) ──
console.log('— §3c the pool row summarises the pool');
{
  const { AccountManager } = R('src/accounts.js');
  // accounts.list() reads the WALL CLOCK (no injectable now on that path), so
  // these fixtures are anchored to real time, not the suite's frozen NOW.
  const RNOW = Date.now();
  const LIVE_S = { accessToken: 'a', refreshToken: 'r', expiresAt: RNOW + H, scopes: ['user:inference'], subscriptionType: 'max' };
  const WIPED_S = { accessToken: '', refreshToken: '', expiresAt: 0, scopes: ['user:inference'], subscriptionType: 'max' };
  // subs: [id, name, refreshTokenExpiresAt, wiped?]
  const buildStore = async (subs, { members = null, current }) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-poolrow-'));
    fs.mkdirSync(path.join(dir, 'subs'), { recursive: true });
    const accounts = [];
    for (const [id, name, exp, wiped] of subs) {
      const d = path.join(dir, 'subs', id); fs.mkdirSync(d, { recursive: true });
      fs.writeFileSync(path.join(d, '.credentials.json'), JSON.stringify({ claudeAiOauth: { ...(wiped ? WIPED_S : LIVE_S), refreshTokenExpiresAt: exp } }));
      accounts.push({ id, name, type: 'subscription', backend: 'claude' });
    }
    accounts.push({ id: 'pool-000000000100', name: 'Pool one', type: 'pooled', backend: 'claude', members, auto: true, hot: true });
    fs.writeFileSync(path.join(dir, 'accounts.json'), JSON.stringify({ version: 1, accounts }));
    fs.symlinkSync(path.join(dir, 'subs', current), path.join(dir, 'subs', 'pool-000000000100'));
    const am = new AccountManager({ dataDir: dir, platform: 'linux' });
    await am.displaySettled();   // B-360d: the list answers from the facts read off the loop — the ONE seam
    return { am, dir, row: () => am.list().accounts.find((a) => a.id === 'pool-000000000100') };
  };
  const cleanup = [];
  // THE MEASURED SHAPE: this instance's only pool is implicit (members:null)
  // with three signed-out subscriptions sitting in the store and the CURRENT
  // target 16 h from its own login deadline. Round 1 read the pool as
  // 'logged-out', named an account dead 700 h that the pool never routes to,
  // offered to re-login it, and MASKED the one warning that mattered.
  {
    const s = await buildStore([
      ['sub-000000000112', 'Account F', RNOW - 15 * H, true],
      ['sub-00000000011c', 'Account N', RNOW - 700 * H, true],
      ['sub-000000000126', 'Account P', RNOW + 9 * 24 * H],
      ['sub-000000000127', 'Account P-01', RNOW - 116 * H, true],
      ['sub-000000000109', 'Account B', RNOW + 16 * H],
      ['sub-000000000145', 'Account Q', RNOW + 12 * 24 * H],
    ], { members: null, current: 'sub-000000000109' });
    cleanup.push(s.dir);
    const ls = s.row().loginState;
    ck('IMPLICIT pool: three signed-out non-members + one expiring CURRENT target ⇒ the row reads EXPIRING', ls.state === 'expiring');
    ck('...and names the member that earned it — the one the pool actually routes to', ls.worstId === 'sub-000000000109' && ls.worstName === 'Account B');
    ck('...over exactly the routing candidates, no signed-out passengers', ls.members.map((m) => m.name).sort().join() === 'Account B,Account P,Account Q');
    ck('...which is exactly poolMembers() (membership for an implicit pool has ONE definition)',
      ls.members.map((m) => m.id).sort().join() === s.am.poolMembers('pool-000000000100').map((m) => m.id).sort().join());
  }
  // The current link target counts even after ITS login dies — the pool is
  // pointed at it, so it is the pool's problem however it got there.
  {
    const s = await buildStore([
      ['sub-000000000123', 'Account W', RNOW - 700 * H, true],
      ['sub-000000000120', 'Account G', RNOW + 9 * 24 * H],
    ], { members: null, current: 'sub-000000000123' });
    cleanup.push(s.dir);
    const ls = s.row().loginState;
    ck("the CURRENT target's dead login is always the pool's finding, member list or not", ls.state === 'logged-out' && ls.worstId === 'sub-000000000123');
    ck('...and it does not evict the healthy members from the summary', verdictOf(ls.members.some((m) => m.id === 'sub-000000000120')));
  }
  // NEGATIVE CONTROL: an EXPLICIT list is a different question — the user
  // NAMED those accounts, so a signed-out one IS the pool's finding.
  {
    const s = await buildStore([
      ['sub-000000000123', 'Account W', RNOW - 700 * H, true],
      ['sub-000000000120', 'Account G', RNOW + 9 * 24 * H],
      ['sub-000000000122', 'Not A Member', RNOW - 700 * H, true],
    ], { members: ['sub-000000000123', 'sub-000000000120'], current: 'sub-000000000120' });
    cleanup.push(s.dir);
    const ls = s.row().loginState;
    ck('NEGATIVE CONTROL: an EXPLICIT member list still reports its signed-out member (the user named it)', ls.state === 'logged-out' && ls.worstId === 'sub-000000000123');
    ck('...and still only over the declared list, never every subscription in the store', !ls.members.some((m) => m.id === 'sub-000000000122'));
  }
  // NEGATIVE CONTROL: a fully healthy implicit pool says nothing at all.
  {
    const s = await buildStore([
      ['sub-000000000104', 'A', RNOW + 9 * 24 * H],
      ['sub-000000000108', 'B', RNOW + 12 * 24 * H],
      ['sub-00000000010f', 'Long Gone', RNOW - 700 * H, true],
    ], { members: null, current: 'sub-000000000104' });
    cleanup.push(s.dir);
    const ls = s.row().loginState;
    ck('NEGATIVE CONTROL: a healthy implicit pool draws NO chip, whatever else is signed out in the store', ls.state === 'ok');
    ck('...(round 1 read this exact store as logged-out — the permanent red chip on a working pool)', ls.worstName === 'A' || ls.worstName === 'B');
  }
  for (const d of cleanup) fs.rmSync(d, { recursive: true, force: true });
}

// ── §4 the warning ladder, on a fake clock ───────────────────────────────
console.log('— §4 warning ladder (fake clock, persisted ledger)');
{
  const watch = R('src/server/login-expiry-watch.js');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew-'));
  let clock = NOW;
  let exp = NOW + 40 * H;          // the member's login deadline
  const filed = [];                 // every inbox item the watcher tried to file
  const accounts = {
    list: () => ({ accounts: [{ id: 'sub-000000000101', name: 'Account K', type: 'subscription', backend: 'claude' }] }),
    decisionLoginStateOf: (id, t) => loginState(creds({ ...LIVE, refreshTokenExpiresAt: exp }), t || clock),
  };
  const userTodos = { add: (key, item) => { filed.push({ key, ...item }); return item; } };
  const mk = () => watch.create({ accounts, userTodos, dataDir, now: () => clock, log: () => {} });

  let w = mk();
  w.sweep();
  ck('40 h out: silent (nothing to say yet)', filed.length === 0);
  clock = exp - 20 * H; w.sweep();
  ck('inside 24 h: ONE item, urgency normal', filed.length === 1 && filed[0].urgency === 'normal');
  ck('...naming the account and the expiry time (the two facts the user needs)', gateOf(/Account K/.test(filed[0].text)) && gateOf(/re-login/i.test(filed[0].text)) && verdictOf(filed[0].text.includes(new Date(exp).toISOString().slice(0, 10))));
  ck('...into the accounts inbox bucket, labelled for the panel', filed[0].key === 'accounts' && filed[0].sessionName === 'Manage Agents');
  clock += 30 * MIN; w.sweep(); w.sweep();
  ck('ONCE per threshold: three more sweeps inside the same window file nothing', filed.length === 1);

  clock = exp - 40 * MIN; w.sweep();
  ck('inside 1 h: a SECOND item, urgency high', filed.length === 2 && filed[1].urgency === 'high');
  clock = exp - 5 * MIN; w.sweep();
  ck('...and only once', filed.length === 2);

  clock = exp + MIN; w.sweep();
  ck('expired: a THIRD and final item, urgency urgent', filed.length === 3 && filed[2].urgency === 'urgent' && verdictOf(/expired/.test(filed[2].text)));
  clock += 6 * H; w.sweep(); w.sweep();
  ck('...and the dead member never speaks again', filed.length === 3);

  // RESTART SURVIVAL: a fresh watcher over the same data dir replays nothing.
  await w.whenWritten();   // B-0248 unit 5 (lane bl-loop-b): the ledger is the store writer's, written on its thread
  ck('the ledger is on disk (atomic store), not in memory only', verdictOf(fs.existsSync(path.join(dataDir, 'login-expiry.json'))));
  const w2 = mk();
  w2.sweep(); w2.sweep();
  ck('RESTART: a brand-new watcher reading the persisted ledger repeats NOTHING', filed.length === 3);

  // RE-LOGIN: a fresh deadline in the future clears the ledger and goes silent.
  exp = clock + 20 * 24 * H;
  const w3 = mk();
  w3.sweep();
  ck('NEGATIVE CONTROL: a re-logged-in member emits nothing', filed.length === 3);
  ck('...and its ledger row is dropped, not kept forever', !w3.ledger()['sub-000000000101']);
  clock = exp - 3 * H; w3.sweep();
  ck('...and the ladder RE-ARMS for the NEW deadline (silence is per-login, not per-account)', filed.length === 4 && verdictOf(/Account K/.test(filed[3].text)));

  // SKIPPED RUNG: a server that was off across the 24 h mark must not file a
  // stale "expires in 24 h" — the most urgent rung fires, the rest are done.
  const dataDir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew2-'));
  const filed2 = [];
  exp = NOW + 40 * H; clock = NOW;
  const w4 = watch.create({ accounts, userTodos: { add: (k, i) => filed2.push(i) }, dataDir: dataDir2, now: () => clock, log: () => {} });
  w4.sweep();
  clock = exp - 20 * MIN; w4.sweep();
  ck('a skipped rung does not fire late: only the 1 h rung speaks, once', filed2.length === 1 && filed2[0].urgency === 'high');
  clock = exp - 10 * MIN; w4.sweep();
  ck('...and the skipped 24 h rung is marked done, never fired retroactively', filed2.length === 1);

  // The inbox refusing an item must NOT be recorded as sent (no silent loss).
  const dataDir3 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew3-'));
  let refuse = true; const filed3 = [];
  exp = NOW + 20 * H; clock = NOW;
  const w5 = watch.create({ accounts, dataDir: dataDir3, now: () => clock, log: () => {},
    userTodos: { add: (k, i) => { if (refuse) throw new Error('this session already has 20 open items'); filed3.push(i); } } });
  w5.sweep();
  ck('a REFUSED inbox write is not silently marked sent', filed3.length === 0 && !w5.ledger()['sub-000000000101']);
  refuse = false; w5.sweep();
  ck('...so the next sweep files it', filed3.length === 1);

  // pure transition, directly
  ck('reviewWarnings: a member with no deadline at all never warns', reviewWarnings(loginState({}, NOW), null, NOW).emit === null);
  ck('reviewWarnings: an unchanged ledger for the SAME deadline stays silent', reviewWarnings(stFor(20 * H), { exp: NOW + 20 * H, sent: ['24h'] }, NOW).emit === null);
  ck('reviewWarnings: the same ledger under a DIFFERENT deadline is a re-login ⇒ it starts fresh', reviewWarnings(stFor(20 * H), { exp: NOW + 999 * H, sent: ['24h', '1h', 'expired'] }, NOW).emit === '24h');
  ck('warnStageFor: ok ⇒ null, <24h ⇒ 24h, <1h ⇒ 1h, dead ⇒ expired', warnStageFor(stFor(9 * 24 * H)) === null && warnStageFor(stFor(20 * H)) === '24h' && warnStageFor(stFor(30 * MIN)) === '1h' && warnStageFor(stFor(-H)) === 'expired');

  // ── ROUND 2 (adversarial verifier): PRE-EXISTING DEATHS. The terminal rung
  // had no staleness gate, so the first sweep after the upgrade filed an
  // `urgent` item for every login that had ever died. Reproduced on the
  // instance this feature was measured on: three of them, dead 15 h, 116 h and
  // 700 h, none of them a routing member — the "For you" badge would open red
  // and blinking about accounts abandoned weeks ago.
  console.log('— §4b round 2: a login that died before we were watching');
  {
    const wiped = (exp) => creds({ accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: exp, scopes: ['user:inference'] });
    const deaths = { 'sub-000000000114': NOW - 15 * H, 'sub-000000000121': NOW - 116 * H, 'sub-000000000105': NOW - 700 * H };
    const rows = Object.keys(deaths).map((id) => ({ id, name: id, type: 'subscription', backend: 'claude' }));
    const acct = { list: () => ({ accounts: rows }), decisionLoginStateOf: (id, t) => loginState(wiped(deaths[id]), t) };
    const dir4 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew4-'));
    const filed4 = [];
    const w6 = watch.create({ accounts: acct, userTodos: { add: (k, i) => filed4.push({ k, ...i }) }, dataDir: dir4, now: () => NOW, log: () => {} });
    w6.sweep();
    ck('FIRST SWEEP of a fresh ledger: only the RECENT death speaks (round 1 filed all three as urgent)', filed4.length === 1 && verdictOf(/sub-000000000114/.test(filed4[0].text)));
    ck('...and it is still urgent — the gate is about age, not about caring less', filed4[0].urgency === 'urgent');
    ck('...the pre-existing ones are RECORDED as done, so they never surface later either', verdictOf(['sub-000000000121', 'sub-000000000105'].every((id) => (w6.ledger()[id]?.sent || []).includes('expired'))));
    w6.sweep(); w6.sweep();
    ck('...and further sweeps stay silent', filed4.length === 1);
    await w6.whenWritten();   // B-0248 unit 5: written on the store writer's thread
    ck("the ledger's birth is persisted, so the grace is spent exactly ONCE per install", verdictOf(Number.isFinite(JSON.parse(fs.readFileSync(path.join(dir4, 'login-expiry.json'), 'utf-8')).since)));

    // NEGATIVE CONTROL 1: a login that dies AFTER we started watching is one
    // WE missed (server was off) — reporting that is the whole promise.
    const later = { 'sub-000000000119': NOW + 40 * H };
    const dir5 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew5-'));
    const filed5 = [];
    let clock5 = NOW;
    const w7 = watch.create({
      accounts: { list: () => ({ accounts: [{ id: 'sub-000000000119', name: 'Account L1', type: 'subscription', backend: 'claude' }] }), decisionLoginStateOf: (id, t) => loginState(wiped(later[id]), t) },
      userTodos: { add: (k, i) => filed5.push(i) }, dataDir: dir5, now: () => clock5, log: () => {},
    });
    w7.sweep();                                  // ledger born here, deadline 40 h out
    clock5 = later['sub-000000000119'] + 200 * H;       // server was off for the whole ladder AND 200 h past the death
    w7.sweep();
    ck('NEGATIVE CONTROL: a death AFTER the ledger was born still speaks, however long the server was off', filed5.length === 1 && filed5[0].urgency === 'urgent');

    // NEGATIVE CONTROL 2: a death just before a fresh install is still news.
    const dir6 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew6-'));
    const filed6 = [];
    const w8 = watch.create({
      accounts: { list: () => ({ accounts: [{ id: 'sub-000000000116', name: 'Account J1', type: 'subscription', backend: 'claude' }] }), decisionLoginStateOf: (id, t) => loginState(wiped(NOW - 20 * MIN), t) },
      userTodos: { add: (k, i) => filed6.push(i) }, dataDir: dir6, now: () => NOW, log: () => {},
    });
    w8.sweep();
    ck('NEGATIVE CONTROL: a login that died 20 min before the very first sweep IS filed (the grace is a day, not "anything past")', filed6.length === 1);

    // The pure transition, directly — including the control that the gate is
    // OPT-IN: without watchingSince the old behaviour is byte-identical.
    const ancient = loginState(wiped(NOW - 700 * H), NOW);
    ck('reviewWarnings: NO watchingSince ⇒ the ancient death still emits (the gate is an added input, never a silent default)', reviewWarnings(ancient, null, NOW).emit === 'expired');
    ck('reviewWarnings: with watchingSince it is suppressed and marked done, with a NAMED reason', verdictOf((() => {
      const r = reviewWarnings(ancient, null, NOW, { watchingSince: NOW });
      return r.emit === null && r.suppressed === 'pre-existing' && r.entry.sent.length === LE.WARN_STAGES.length;
    })()));
    ck('reviewWarnings: BOTH clauses are load-bearing — inside the grace, or after we started watching, it still emits', verdictOf([
      reviewWarnings(loginState(wiped(NOW - 20 * MIN), NOW), null, NOW, { watchingSince: NOW }).emit === 'expired',
      reviewWarnings(ancient, null, NOW, { watchingSince: NOW - 900 * H }).emit === 'expired',
    ].every(Boolean)));
    ck('reviewWarnings: a logged-out record with NO readable deadline cannot be dated ⇒ never suppressed (firing is the fail-safe direction)',
      reviewWarnings(loginState(creds({ accessToken: '', refreshToken: '', scopes: ['user:inference'] }), NOW), null, NOW, { watchingSince: NOW }).emit === 'expired');
    ck('reviewWarnings: the FUTURE rungs are untouched by the gate (a 24 h warning is always news)',
      reviewWarnings(stFor(20 * H), null, NOW, { watchingSince: NOW }).emit === '24h');

    for (const d of [dir4, dir5, dir6]) fs.rmSync(d, { recursive: true, force: true });
  }

  // ── ROUND 3 (adversarial verifier): the item text branched on the RUNG, and
  // `warnStageFor` maps BOTH 'expired' and 'logged-out' onto the terminal
  // 'expired' rung. A wiped file is produced by ANY unrecoverable refresh (a
  // revoked or rotated session, an explicit logout in an isolated dir), not
  // only by the deadline passing, and the CLI KEEPS refreshTokenExpiresAt when
  // it blanks the tokens — so the deadline can still be in the FUTURE. The
  // inbox then said the login "expired" at a date weeks out, at urgency
  // `urgent`, while the chip on the same row said "signed out". Two surfaces,
  // one record, opposite claims. (Every wiped dir on the instance this was
  // built on happens to have a PAST deadline, which is why §4/§4b never hit
  // it — the fixtures inherited the local sample, not the shape.)
  console.log('— §4c round 3: a wiped credential file whose deadline has not passed yet');
  {
    const wiped = (exp) => creds({ accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: exp, scopes: ['user:inference'] });
    const future = loginState(wiped(NOW + 20 * 24 * H), NOW);
    ck('the reading itself is honest: signed out, with a POSITIVE msLeft', future.state === 'logged-out' && future.msLeft === 20 * 24 * H);
    ck('...and it is still the terminal RUNG (the tokens are gone: every turn fails right now)', warnStageFor(future) === 'expired');
    const txt = watch.itemTextFor('expired', 'Account F', future);
    ck('the inbox item never says "expired" about a timestamp in the future', !/expired/.test(txt));
    ck('...it says what actually happened — the CLI cleared the tokens — and asks for the re-login', gateOf(/is signed out/.test(txt)) && gateOf(/the CLI cleared its tokens/.test(txt)) && verdictOf(/re-login it in Manage Agents/.test(txt)));
    ck('...and it does not quote a "session ended" date that has not happened', !/session ended/.test(txt));
    ck('the two surfaces now agree: the chip for the SAME record also says signed out', verdictOf((() => {
      const ma = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
      return /ls\.state === 'logged-out' \? t\('login signed out — re-login'\)/.test(ma) && /is signed out/.test(txt);
    })()));
    // NEGATIVE CONTROLS — the two shapes that were already right.
    const past = loginState(wiped(NOW - 30 * H), NOW);
    const txtPast = watch.itemTextFor('expired', 'Account O', past);
    ck('...and the date is NOT dropped for the common shape (deadline already passed): it moves into the clause', gateOf(/is signed out/.test(txtPast)) && verdictOf(/its login session ended 2026-/.test(txtPast)));
    const expired = loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW - H }), NOW);
    ck('NEGATIVE CONTROL: a plainly EXPIRED login (tokens still on disk) keeps the shipped "expired <when>" wording',
      expired.state === 'expired' && verdictOf(/^Claude login for "X" expired 2026-.* — re-login it in Manage Agents$/.test(watch.itemTextFor('expired', 'X', expired))));
    ck('NEGATIVE CONTROL: the FUTURE rungs are untouched (they were never about the wiped shape)',
      verdictOf(/^Claude login for "X" expires in 20 h \(2026-.*\) — re-login it in Manage Agents$/.test(watch.itemTextFor('24h', 'X', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 20 * H }), NOW)))));
    // The sweep files it as one urgent item, once — nothing about the wording
    // change may weaken the ledger.
    const dir7 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew7-'));
    const filed7 = [];
    const w9 = watch.create({
      accounts: { list: () => ({ accounts: [{ id: 'sub-000000000138', name: 'Account F', type: 'subscription', backend: 'claude' }] }), decisionLoginStateOf: (id, t) => loginState(wiped(NOW + 20 * 24 * H), t) },
      userTodos: { add: (k, i) => filed7.push(i) }, dataDir: dir7, now: () => NOW, log: () => {},
    });
    w9.sweep(); w9.sweep();
    ck('the sweep files exactly one URGENT item for it and the ledger stops there', filed7.length === 1 && filed7[0].urgency === 'urgent');
    ck('...the future deadline lives in the DETAIL, in the future tense, beside the state', gateOf(/Login session ends: 2026-/.test(filed7[0].detail)) && verdictOf(/State: logged-out/.test(filed7[0].detail)));
    ck('...and a PAST deadline reads "ended" there (the same tense rule as the text)', verdictOf((() => {
      const dir8 = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew8-'));
      const f8 = [];
      watch.create({
        accounts: { list: () => ({ accounts: [{ id: 'sub-000000000125', name: 'P', type: 'subscription', backend: 'claude' }] }), decisionLoginStateOf: (id, t) => loginState(wiped(NOW - 20 * MIN), t) },
        userTodos: { add: (k, i) => f8.push(i) }, dataDir: dir8, now: () => NOW, log: () => {},
      }).sweep();
      fs.rmSync(dir8, { recursive: true, force: true });
      return f8.length === 1 && /Login session ended: 2026-/.test(f8[0].detail);
    })()));
    fs.rmSync(dir7, { recursive: true, force: true });
  }


  // ── 2026-09-07 RECOVERY: an inbox item is a CLAIM. When a member is
  // re-logged in, the claim is false and the thing that filed it must retract
  // it. Measured on this instance: the owner re-logged two members (fresh
  // tokens, a deadline 29 days out) and the "For you" panel still listed
  // `Claude login for "Account F" is signed out …` as OPEN — the ledger reset
  // only silences FUTURE filings. These legs drive the REAL UserTodoManager,
  // not a stub, because "clients update live" is a property of the store's own
  // resolve path (setStatus → save + onChange broadcast).
  console.log('— §4d re-login retracts the warnings it filed');
  {
    const { UserTodoManager } = R('src/user-todos.js');
    const wiped = (exp) => creds({ accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: exp, scopes: ['user:inference'] });
    const live = (exp, at) => creds({ ...LIVE, expiresAt: at + H, refreshTokenExpiresAt: exp });

    // A world: one subscription, a fake clock, the real inbox store.
    const world = (startCreds, { name = 'Account F', id = 'sub-000000000112', at = NOW } = {}) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lewrec-'));
      const st = { clock: at, creds: startCreds, broadcasts: 0, dir };
      st.todos = new UserTodoManager({ dataDir: dir, onChange: () => { st.broadcasts++; } });
      st.journal = [];
      st.accounts = {
        list: () => ({ accounts: [{ id, name, type: 'subscription', backend: 'claude' }] }),
        decisionLoginStateOf: (_id, t) => ({ ...loginState(st.creds, t || st.clock), ...(st.writtenAt != null ? { writtenAt: st.writtenAt } : {}) }),
      };
      st.mk = () => watch.create({ accounts: st.accounts, userTodos: st.todos, dataDir: dir, now: () => st.clock, log: (...a) => st.journal.push(a.join(' ')) });
      st.w = st.mk();
      st.open = () => st.todos.snapshot().open;
      st.done = () => st.todos.snapshot().resolved;
      st.cleanup = () => { try { st.todos.flush(); } catch { } fs.rmSync(dir, { recursive: true, force: true }); };
      return st;
    };

    // (a) THE REPRODUCTION, end to end: died 20 min ago (inside the grace, so
    // it IS filed) → re-login → the item must be gone.
    {
      const s = world(wiped(NOW - 20 * MIN));
      s.w.sweep();
      const filedId = s.open()[0]?.id;
      ck('(a) the death files ONE open item', s.open().length === 1 && verdictOf(/is signed out/.test(s.open()[0].text)));
      const beforeBroadcasts = s.broadcasts;
      s.clock += 30 * MIN;
      s.creds = live(s.clock + 29 * 24 * H, s.clock); // the owner's actual shape: fresh tokens, 29 days out
      const r = s.w.sweep();
      ck('(a) the re-login RESOLVES the item the watch filed (this is the reported defect)', s.open().length === 0);
      ck('...as done, not deleted, and not reopened', verdictOf(s.done().some((i) => i.id === filedId && i.status === 'done')));
      ck('...through the store, so every open client is told (onChange fired)', s.broadcasts > beforeBroadcasts);
      ck('...attributed to neither the user nor an agent (the panel says "automatically")', s.todos.get(filedId).resolvedBy === watch.RESOLVED_BY && watch.RESOLVED_BY === 'system');
      ck('...and the journal says it ONCE, naming the account by its id (B-ae8c r12279: never its name) and the count', s.journal.filter((l) => /sub-000000000112: re-logged in — 1 warning cleared/.test(l)).length === 1 && !s.journal.some((l) => l.includes('Account F')));
      ck('...the sweep reports it to its caller (the route logs the count)', verdictOf((r.resolved || []).some((x) => x.id === 'sub-000000000112' && x.n === 1)));
      const j0 = s.journal.length;
      s.w.sweep(); s.w.sweep();
      ck('...and it is not re-resolved or re-announced on every later sweep', s.journal.length === j0 && s.done().filter((i) => i.id === filedId).length === 1);
      ck('...the ledger row is gone (nothing left to remember)', !s.w.ledger()['sub-000000000112']);

      // A LATER expiry files a NEW item — recovery must not disarm the ladder.
      s.clock = s.creds.claudeAiOauth.refreshTokenExpiresAt - 20 * H;
      s.w.sweep();
      ck('(a) a later expiry on the NEW deadline files a NEW item', s.open().length === 1 && gateOf(/expires in 20 h/.test(s.open()[0].text)) && s.open()[0].id !== filedId);
      s.cleanup();
    }

    // (b) ALL THREE rungs are retracted, and the count says three.
    {
      const s = world(live(NOW + 40 * H, NOW));
      s.w.sweep();
      s.clock = NOW + 20 * H; s.w.sweep();          // 24h
      s.clock = NOW + 39.5 * H; s.w.sweep();        // 1h
      s.clock = NOW + 41 * H; s.w.sweep();          // expired
      ck('(b) the full ladder leaves three open items', s.open().length === 3);
      s.clock += H;
      s.creds = live(s.clock + 20 * 24 * H, s.clock);
      s.w.sweep();
      ck('(b) a re-login clears ALL of them', s.open().length === 0);
      ck('...and says so once, with the plural', s.journal.filter((l) => /re-logged in — 3 warnings cleared/.test(l)).length === 1);
      s.cleanup();
    }

    // (c) NEGATIVE CONTROL — an item the USER already resolved is neither
    // re-resolved nor REOPENED, and the count only claims what it did.
    {
      const s = world(wiped(NOW - 20 * MIN));
      s.w.sweep();
      const id = s.open()[0].id;
      s.todos.setStatus(id, 'dismissed', 'user');
      const at = s.todos.get(id).resolvedAt;
      s.clock += 30 * MIN;
      s.creds = live(s.clock + 20 * 24 * H, s.clock);
      s.w.sweep();
      const it = s.todos.get(id);
      ck('(c) NEGATIVE CONTROL: a user-dismissed item stays dismissed (never reopened, never re-stamped)', it.status === 'dismissed' && it.resolvedBy === 'user' && it.resolvedAt === at);
      ck('...and the watch does not claim to have cleared anything', !s.journal.some((l) => /re-logged in/.test(l)));
      s.cleanup();
    }

    // (d) NEGATIVE CONTROL — items belonging to ANYTHING ELSE are untouched:
    // another member's warning, and an agent's own vibespace-ask item.
    {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lewrec2-'));
      const todos = new UserTodoManager({ dataDir: dir, onChange: () => {} });
      const agentItem = todos.add('claude:abc-123', { origin: 'agent', text: 'Which database should I use?', by: 'agent', urgency: 'high' });
      let clock = NOW;
      const state = { a: wiped(NOW - 20 * MIN), b: wiped(NOW - 30 * MIN) };
      const w = watch.create({
        accounts: {
          list: () => ({ accounts: [{ id: 'sub-000000000104', name: 'Account A', type: 'subscription', backend: 'claude' }, { id: 'sub-000000000108', name: 'Account E', type: 'subscription', backend: 'claude' }] }),
          decisionLoginStateOf: (id, t) => loginState(state[id === 'sub-000000000104' ? 'a' : 'b'], t || clock),
        }, userTodos: todos, dataDir: dir, now: () => clock, log: () => {},
      });
      w.sweep();
      ck('(d) two dead members + one agent question = three open items', todos.snapshot().open.length === 3);
      clock += 30 * MIN;
      state.a = live(clock + 20 * 24 * H, clock);   // ONLY A is re-logged in
      w.sweep();
      const open = todos.snapshot().open;
      ck("(d) NEGATIVE CONTROL: re-logging A clears A only — B's warning stays open", open.length === 2 && gateOf(open.some((i) => /Account E/.test(i.text))) && !open.some((i) => /Account A/.test(i.text)));
      ck("...and the AGENT's item (different session, not ours to touch) is untouched", todos.get(agentItem.id).status === 'open' && todos.get(agentItem.id).resolvedBy === null);
      try { todos.flush(); } catch { }
      fs.rmSync(dir, { recursive: true, force: true });
    }

    // (e) NEGATIVE CONTROL — a credentials REWRITE that keeps the SAME
    // deadline is not a new session. (A creds file copied between machines, an
    // import, an access-token refresh: nothing was fixed, so nothing may be
    // cleared.) Same for a wiped file whose deadline is in the FUTURE — the
    // number went up, but the tokens are still gone.
    {
      const s = world(live(NOW + 20 * H, NOW));
      s.w.sweep();
      ck('(e) 20 h out files the 24 h warning', s.open().length === 1);
      s.clock += 10 * MIN;
      s.creds = live(NOW + 20 * H, s.clock);        // rewritten, SAME deadline
      s.w.sweep();
      ck('(e) NEGATIVE CONTROL: a rewrite with the SAME deadline resolves nothing', s.open().length === 1 && !s.journal.some((l) => /re-logged in/.test(l)));
      s.creds = wiped(s.clock + 30 * 24 * H);       // signed out, deadline in the FUTURE
      s.w.sweep();
      ck('(e) NEGATIVE CONTROL: a WIPED file with a newer deadline is not a re-login (the tokens are gone)', !s.journal.some((l) => /re-logged in/.test(l)));
      s.cleanup();
    }
    // (e2) THE EARLIER DEADLINE — and why the predicate asks "changed", not
    // "grew". An org with a SHORT session policy hands back a deadline that
    // can be EARLIER than the one we warned about (warned with 20 h left, the
    // new session is 12 h long). A `>` test leaves that now-false item open
    // forever — the exact defect being fixed, just one scenario over.
    {
      const s = world(live(NOW + 20 * H, NOW));
      s.w.sweep();
      const stale = s.open()[0]?.id;
      ck('(e2) the 24 h rung fires with 20 h left', s.open().length === 1 && verdictOf(/expires in 20 h/.test(s.open()[0].text)));
      s.clock += 10 * MIN;
      s.creds = live(s.clock + 12 * H, s.clock);    // a 12 h session: EARLIER than the deadline we warned about
      s.w.sweep();
      ck('(e2) a re-login onto a SHORTER session still retracts the stale item', s.todos.get(stale).status === 'done');
      ck('...and re-arms immediately with the accurate one (a deserved warning is never lost by a retraction)',
        s.open().length === 1 && s.open()[0].id !== stale && verdictOf(/expires in 12 h/.test(s.open()[0].text)));
      s.cleanup();
    }
    // The pure predicate directly (each clause load-bearing).
    ck('reloggedIn: ALIVE + a readable deadline that CHANGED — never "grew"', LE.reloggedIn(stFor(20 * 24 * H), NOW - H) === true
      && LE.reloggedIn(stFor(20 * 24 * H), NOW + 20 * 24 * H) === false            // same deadline = same session
      && LE.reloggedIn(stFor(3 * H), NOW + 20 * H) === true                        // EARLIER, but different = a new session
      && LE.reloggedIn(loginState(wiped(NOW + 30 * 24 * H), NOW), NOW - H) === false
      && LE.reloggedIn(loginState({}, NOW), NOW - H) === false
      && LE.reloggedIn(stFor(20 * 24 * H), null) === true);

    // (f) RESTART SURVIVAL of the FILED-ID ledger — the ids must be on disk,
    // or a server that restarts between the warning and the re-login can never
    // retract (which is the shipped bug, just with an extra step).
    {
      const s = world(wiped(NOW - 20 * MIN));
      s.w.sweep();
      const id = s.open()[0].id;
      await s.w.whenWritten();   // B-0248 unit 5: written on the store writer's thread
      const onDisk = JSON.parse(fs.readFileSync(path.join(s.dir, 'login-expiry.json'), 'utf-8'));
      ck('(f) the filed item id is PERSISTED with the member row', verdictOf((onDisk.members['sub-000000000112'].items || []).some((r) => r.id === id)));
      s.clock += 30 * MIN;
      s.creds = live(s.clock + 20 * 24 * H, s.clock);
      const w2 = s.mk();                              // a brand-new watcher, as after a restart
      w2.sweep();
      ck('(f) RESTART: a fresh watcher retracts the item its predecessor filed', s.open().length === 0 && s.todos.get(id).status === 'done');
      s.cleanup();
    }

    // (g) THE IMMEDIATE SWEEP after a login runs ONCE and is idempotent — the
    // poll tick that lands seconds later must not re-announce anything.
    {
      const s = world(wiped(NOW - 20 * MIN));
      s.w.sweep();
      s.clock += 30 * MIN;
      s.creds = live(s.clock + 20 * 24 * H, s.clock);
      const r1 = s.w.sweep();                         // the route's immediate sweep
      const r2 = s.w.sweep();                         // the scheduled poll, right behind it
      ck('(g) the immediate sweep clears it; the poll behind it clears nothing more', (r1.resolved || []).length === 1 && (r2.resolved || []).length === 0);
      ck('...and the journal line appears exactly once', s.journal.filter((l) => /re-logged in/.test(l)).length === 1);
      s.cleanup();
    }

    // (h) THE SESSION-POLICY HINT — only from a MEASURED span, only while it
    // still describes this session, and never from a mtime we did not witness.
    console.log('— §4e the short-session hint');
    {
      const s = world(live(NOW + 40 * H, NOW));
      s.writtenAt = NOW - 10 * H;
      s.w.sweep();                                    // observed; nothing to say yet
      ck('(h) 40 h out with no witnessed login says nothing', s.open().length === 0);
      ck('...and a healthy member is OBSERVED without a warning row (the split that makes the measurement possible at all)',
        s.w.seen()['sub-000000000112']?.exp === NOW + 40 * H && !s.w.ledger()['sub-000000000112']);
      // A LOGIN we witness: the deadline changes AND the file was written
      // since our last look, inside one sweep of it.
      s.clock += 4 * MIN;
      s.writtenAt = s.clock - 30e3;
      s.creds = live(s.writtenAt + 24 * H, s.clock);  // a 24 h org session policy
      s.w.sweep();
      ck('(h) a witnessed login files the 24 h rung AND names the short session', s.open().length === 1
        && verdictOf(/its last login session lasted only ~24 h — this org's session policy may be short/.test(s.open()[0].text)));
      await s.w.whenWritten();   // B-0248 unit 5: written on the store writer's thread
      ck('...and the measurement is persisted in the OBSERVATION log for the next session',
        JSON.parse(fs.readFileSync(path.join(s.dir, 'login-expiry.json'), 'utf-8')).seen['sub-000000000112'].spanMs === 24 * H);
      ck('...in the observation log, never in the warning row (two stores, two questions)',
        !!s.w.seen()['sub-000000000112'] && !!s.w.ledger()['sub-000000000112'] && !('spanMs' in s.w.ledger()['sub-000000000112']));
      s.cleanup();
    }
    {
      // NEGATIVE CONTROL: the naive predicate. A HEALTHY 30-day login whose
      // file was refreshed an hour ago has (deadline − mtime) = 20 h, which is
      // exactly what "the deadline is < 36 h after the file's last write"
      // measures — and it is a lie. Nothing was witnessed, so nothing is said.
      const s = world(live(NOW + 30 * 24 * H, NOW));
      s.writtenAt = NOW - H;
      s.w.sweep();
      s.clock = NOW + 30 * 24 * H - 20 * H;           // the 24 h rung, 29 days into a healthy login
      s.writtenAt = s.clock - H;                      // last access-token refresh: an hour ago
      s.w.sweep();
      ck('(h) NEGATIVE CONTROL: an actively-refreshed 30-day login gets the warning WITHOUT the policy hint', s.open().length === 1
        && gateOf(/expires in 20 h/.test(s.open()[0].text)) && !/session policy/.test(s.open()[0].text));
      s.cleanup();
    }
    ck('measureLoginSpan: witnessed ⇒ the span; every missing clause ⇒ null', verdictOf((() => {
      const gap = 15 * 60e3;
      const info = { refreshExpiresAt: NOW + 24 * H, writtenAt: NOW - 60e3, msLeft: 24 * H, state: 'ok' };
      const prev = { exp: NOW - 5 * H, sent: [], at: NOW - 4 * MIN };
      return watch.measureLoginSpan(info, prev, NOW, gap) === 24 * H + 60e3
        && watch.measureLoginSpan(info, { ...prev, at: NOW - 40 * MIN }, NOW, gap) === null   // we were not watching
        && watch.measureLoginSpan(info, { ...prev, exp: info.refreshExpiresAt }, NOW, gap) === null // deadline unchanged
        && watch.measureLoginSpan({ ...info, writtenAt: NOW - 10 * H }, prev, NOW, gap) === null    // file predates our look
        && watch.measureLoginSpan({ ...info, writtenAt: null }, prev, NOW, gap) === null            // no mtime at all
        && watch.measureLoginSpan(info, { ...prev, at: null }, NOW, gap) === null;                  // no previous observation
    })()));
    ck('the hint is empty for an unmeasured / long / absurd span, and speaks only under 36 h', watch.shortSessionHint(null) === ''
      && watch.shortSessionHint(40 * H) === '' && watch.shortSessionHint(LE.SHORT_SESSION_MS) === ''
      && verdictOf(/~24 h/.test(watch.shortSessionHint(24 * H))));
    ck('a STALE measurement (shorter than what is left) is not quoted by the SENTENCE itself', verdictOf((() => {
      const info = loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 20 * H }), NOW);
      return !/session policy/.test(watch.itemTextFor('24h', 'X', info, { spanMs: 2 * H }))
        && /session policy/.test(watch.itemTextFor('24h', 'X', info, { spanMs: 24 * H }));
    })()));
    ck('NEGATIVE CONTROL: the terminal rungs never carry the hint (they are not about how long the session was)',
      !/session policy/.test(watch.itemTextFor('expired', 'X', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW - H }), NOW), { spanMs: 24 * H }))
      && !/session policy/.test(watch.itemTextFor('expired', 'X', loginState(wiped(NOW - H), NOW), { spanMs: 24 * H })));
  }

  for (const d of [dataDir, dataDir2, dataDir3]) fs.rmSync(d, { recursive: true, force: true });
}

// (§5 the wiring pins: MOVED to the fast scripts/test-login-expiry-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)


// ── §5b the immediate post-login sweep, FUNCTIONALLY ─────────────────────
// The grep pins above say the call sites exist. This drives the REAL routes
// factory with a stub express app, captures its handlers and calls them — the
// only way to prove the lazy getter actually resolves at request time (the
// lost-export / Proxy-swallowed class: 2.333.0, 2.341.1, 2.343.0) and that a
// login fires the sweep, including on the merge branch that returns early.
//
// ROUND 2, THE FIXTURE ITSELF WAS THE BUG. Round 1 stubbed
// `reloginResolve: () => ({ loggedIn: true })` — a shape that method has never
// returned. It answers `{outcome}` plus, on two of its four outcomes, a nested
// `{account}`; the route's `if (r?.loggedIn)` was therefore reading `undefined`
// and the immediate sweep was DEAD on the exact route the inbox item and the
// login chip send the user to, while the suite stayed green. So the shapes
// below are not written by hand at all: `realResolve()` builds a temp accounts
// store, drives the REAL AccountManager.reloginResolve, and hands the route the
// object it actually returned. A change to that method's shape lands here.
console.log('— §5b the immediate sweep after a login (real routes factory)');
{
  const routes = R('src/server/account-usage-routes.js');
  const { AccountManager } = R('src/accounts.js');
  const RH = 3600e3;
  const tmpDirs = [];
  const subCreds = (dir, id, { exp, email, at = Date.now() }) => {
    const d = path.join(dir, 'subs', id);
    fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    fs.writeFileSync(path.join(d, '.credentials.json'), JSON.stringify({
      claudeAiOauth: { accessToken: 'sk-ant-oat-x', refreshToken: 'sk-ant-ort-x', expiresAt: at + RH, refreshTokenExpiresAt: exp, scopes: ['user:inference'], subscriptionType: 'max' },
    }));
    fs.writeFileSync(path.join(d, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: 'p-' + email.split('@')[0] + '-made-up', organizationUuid: 'org-example', organizationName: 'Org' } }));   // B-87fd identity unit 3: a CLI-shaped record (the person in the organisation)
  };
  const mkStore = (accts) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lereal-'));
    tmpDirs.push(dir);
    fs.mkdirSync(path.join(dir, 'subs'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'accounts.json'), JSON.stringify({ version: 1, accounts: accts }));
    return { dir, am: new AccountManager({ dataDir: dir, platform: 'linux' }) };
  };
  /** THE REAL ANSWER for each of reloginResolve's four outcomes, captured from
   *  an actual call. `at` shifts the access-token expiry so two 'same' answers
   *  can differ the way two different logins do. */
  // B-87fd identity unit 3: the relogin decides on the ONE comparison — BEFORE is what the row's folder named at the «sign in again»
  // press (reloginBegin), so each scene signs the row in first, presses, then signs in as the scene's account; «moved» needs the other
  // row's own kept facts (its folder signed in, settled)
  // …and the sign-in helper's own «success» for THAT press's attempt (the resolve judges only a sign-in new since the press, r2734)
  const helperDone = (dir, id, begun) => fs.writeFileSync(path.join(dir, 'subs', id, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state: 'success', attempt: begun && begun.attempt, updatedAt: Date.now() }));
  const realResolve = async (kind, { at = Date.now() } = {}) => {
    const me = { id: 'sub-000000000101', name: 'Account F', type: 'subscription', backend: 'claude', email: 'account-f@example.com' };
    if (kind === 'pending') { const { am } = mkStore([me]); return am.reloginResolve('sub-000000000101'); }
    if (kind === 'moved') {
      const other = { id: 'sub-000000000102', name: 'Account H', type: 'subscription', backend: 'claude', email: 'other@example.com' };
      const { dir, am } = mkStore([me, other]);
      subCreds(dir, 'sub-000000000101', { exp: at + 29 * 24 * RH, email: 'account-f@example.com', at });
      subCreds(dir, 'sub-000000000102', { exp: at + 29 * 24 * RH, email: 'other@example.com', at });
      await am.signinFactsSettled(null, { withinMs: 0 });
      const begun = am.reloginBegin('sub-000000000101');
      subCreds(dir, 'sub-000000000101', { exp: at + 29 * 24 * RH, email: 'other@example.com', at });
      helperDone(dir, 'sub-000000000101', begun);
      return am.reloginResolve('sub-000000000101');
    }
    const { dir, am } = mkStore([me]);
    subCreds(dir, 'sub-000000000101', { exp: at + 29 * 24 * RH, email: 'account-f@example.com', at });
    const begun = am.reloginBegin('sub-000000000101');
    subCreds(dir, 'sub-000000000101', { exp: at + 29 * 24 * RH, email: kind === 'split' ? 'stranger@example.com' : 'account-f@example.com', at });
    helperDone(dir, 'sub-000000000101', begun);
    return am.reloginResolve('sub-000000000101');
  };
  const REAL = { same: await realResolve('same'), moved: await realResolve('moved'), split: await realResolve('split'), pending: await realResolve('pending') };
  ck('FIXTURE SOURCE: the real reloginResolve answers {outcome} — and NEVER a top-level loggedIn (round 1 gated on exactly that)',
    REAL.same.outcome === 'same' && REAL.moved.outcome === 'moved' && REAL.split.outcome === 'split' && REAL.pending.outcome === 'pending'
    && verdictOf(['same', 'moved', 'split', 'pending'].every((k) => REAL[k].loggedIn === undefined)));
  ck('...the captured login rides in a NESTED account on same/split, and `moved` carries no account at all',
    REAL.same.account?.loggedIn === true && REAL.split.account?.loggedIn === true
    && REAL.moved.account === undefined && REAL.moved.movedTo?.id === 'sub-000000000102'
    && REAL.pending.account === undefined);

  const mkApp = () => {
    const h = { get: new Map(), post: new Map(), patch: new Map(), delete: new Map(), put: new Map() };
    const app = {};
    for (const m of Object.keys(h)) app[m] = (p, ...fns) => h[m].set(p, fns[fns.length - 1]);
    app.use = () => {};
    return { app, h };
  };
  // the account doors answer behind their own landing (src/accounts.js landed, one act after the other): the answer is waited for, a
  // few turns of the loop at most
  const call = async (fn, req = {}) => {
    let code = 200, body = null, said = false;
    const res = { status(c) { code = c; return this; }, json(b) { body = b; said = true; return this; } };
    await fn({ params: {}, query: {}, body: {}, headers: {}, ...req }, res);
    for (let i = 0; i < 200 && !said; i++) await new Promise((r) => setTimeout(r, 5));
    return { code, body };
  };
  // A watch stand-in that only counts. The real one is exercised in §4d/§5c.
  const mkWatch = () => { const w = { n: 0, sweep() { w.n++; return { emitted: [], resolved: [{ id: 'sub-000000000101', n: 2 }] }; } }; return w; };
  const build = (acctOverrides, watch_) => {
    const { app, h } = mkApp();
    const accounts = actsOf({
      list: () => ({ accounts: [] }), get: () => null, subDir: () => '/tmp/nope',
      reloginResolve: () => REAL.same, finalizeSubscription: () => ({ loggedIn: true }),
      finalizeCodexSubscription: () => ({ loggedIn: true }), _subscriptionLoginStatus: () => null,
      ...acctOverrides,
    });
    // THE DECISION ROAD the finalize's same-account fold reads (B-360d, line 228; 主开发 r2067), in the real store's shapes over
    // this stand-in's OWN list: every sign-in row it lists is read (its email is its file's answer); a stand-in that brings its own
    // road keeps it
    const at = Date.now();
    const readRows = () => (accounts.list().accounts || []).map((a) => (a && (a.type === 'subscription' || a.type === 'pooled') ? { ...a, facts: { state: 'read', at } } : a));
    const settled = async (ids = null) => ({ since: at, facts: new Map(readRows().filter((a) => a.facts && (!Array.isArray(ids) || ids.includes(a.id))).map((a) => [a.id, { state: 'read', auth: { loggedIn: true, email: a.email || null }, at, from: at, target: null }])) });
    for (const [k, f] of Object.entries({ decisionList: () => ({ accounts: readRows() }), decisionRowOf: (id) => readRows().find((a) => a.id === id) || null, signinFactsNow: settled, signinFactsSettled: settled,
      signinFacts: () => ({ state: 'read', auth: { loggedIn: true }, at }), rowOfAccount: (_id, rows) => ({ one: rows[0] || null, sure: rows.length > 0, apart: [] }) /* …and the one comparison of two rows: here a row of the same address is the same account */ })) if (typeof accounts[k] !== 'function') accounts[k] = f;
    routes.create({
      app, rootDir: REPO, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node',
      CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/tmp/helper.js', activeSessions: new Map(), auth: { enabled: false },
      engine: { clearSealedOrders: () => {} }, serverSetting: () => null, recordUsageAttribution: () => {},
      liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'claude auth login',
      getAccounts: () => accounts, getHosts: () => null, getMounts: () => null,
      getTelemetry: () => null, getUsageHistory: () => null,
      getLoginExpiryWatch: () => watch_,
    });
    return h;
  };

  {
    const w = mkWatch();
    const h = build({}, w);
    const r = await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck('a successful RE-LOGIN sweeps the watch, through the lazy getter', w.n === 1 && r.code === 200);
    ck("...and the route's own answer is unchanged (the sweep is a side effect, never the reply)",
      r.body?.success === true && r.body?.outcome === 'same' && r.body?.account?.loggedIn === true);
  }
  {
    // 'moved' relocated a LIVE login into another record — that record's ledger
    // row is what needs retracting, and there is no `account` here to ask.
    const w = mkWatch();
    const h = build({ reloginResolve: () => REAL.moved }, w);
    const r = await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck("outcome 'moved' sweeps too (a login landed — in ANOTHER record)", w.n === 1 && r.body?.movedTo?.id === 'sub-000000000102');
  }
  {
    const w = mkWatch();
    const h = build({ reloginResolve: () => REAL.split }, w);
    await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck("outcome 'split' sweeps (the login was minted into a new record)", w.n === 1);
  }
  {
    const w = mkWatch();
    const h = build({ reloginResolve: () => REAL.pending }, w);
    await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck("NEGATIVE CONTROL: outcome 'pending' sweeps nothing — the browser flow is not finished", w.n === 0);
  }
  {
    // THE POLL. manage-agents hits this route every 3 s for up to 5 minutes and
    // 'same' is the answer for every one of them once a login is on disk. A
    // side effect hung on the answer runs ~100×; measured before the fix: 100
    // polls → 100 sweeps.
    const w = mkWatch();
    let answer = REAL.same;
    const h = build({ reloginResolve: () => answer }, w);
    const route = h.post.get('/api/accounts/:id/relogin-finalize');
    for (let i = 0; i < 100; i++) await call(route, { params: { id: 'sub-000000000101' } });
    ck('100 polls of the SAME answer sweep exactly once (a polled route carries no per-call side effect)', w.n === 1);
    // …and the login the user is actually completing must NOT be skipped. This
    // is why the gate is a fingerprint and not an "already swept this account"
    // latch: re-logging a still-logged-in account answers 'same' from poll #1.
    answer = await realResolve('same', { at: Date.now() + 8 * RH });
    for (let i = 0; i < 10; i++) await call(route, { params: { id: 'sub-000000000101' } });
    ck('...and a genuinely NEW login arriving mid-poll still sweeps (never a boolean latch)', w.n === 2);
    for (let i = 0; i < 10; i++) await call(route, { params: { id: 'sub-000000000101' } });
    ck('...then goes quiet again', w.n === 2);
  }
  {
    const w = mkWatch();
    const h = build({}, w);
    await call(h.post.get('/api/accounts/subscription/:id/finalize'), { params: { id: 'sub-000000000101' } });
    ck('the ADD-subscription finalize sweeps once too', w.n === 1);
  }
  {
    // The auto-merge branch returns EARLY with its own res.json. The sweep
    // above `fin` covers both exits — but it runs BEFORE mergeSubscription
    // moves the fresh credentials into the survivor's dir, so a SECOND sweep
    // follows the merge. (§5c asserts the EFFECT, with a real merge.)
    const w = mkWatch();
    const h = build({
      finalizeSubscription: () => ({ loggedIn: true, email: 'x@example.com' }),
      list: () => ({ accounts: [{ id: 'sub-000000000122', backend: 'claude', type: 'subscription', email: 'x@example.com' }] }),
      // the fresh row EXISTS (since line 228 the route asks, after its read-now, that the row it finalizes was not folded elsewhere)
      get: (id) => (id === 'sub-000000000101' ? { id: 'sub-000000000101', backend: 'claude', type: 'subscription' } : null),
      mergeSubscription: () => ({ id: 'sub-000000000122' }),   // (which rows are one account: test-accounts-foreign-signin E)
    }, w);
    const r = await call(h.post.get('/api/accounts/subscription/:id/finalize'), { params: { id: 'sub-000000000101' } });
    ck('...the auto-merge branch sweeps once before the merge and once after it', w.n === 2 && r.body?.merged === true);
  }
  {
    const w = mkWatch();
    const h = build({}, w);
    await call(h.post.get('/api/accounts/codex-subscription/:id/finalize'), { params: { id: 'cx-1' } });
    ck('the codex device-auth completion sweeps too (a login finished — the roster moved)', w.n === 1);
  }
  {
    // A sweep that throws must not turn a successful login into a 400.
    const bad = { sweep() { throw new Error('boom'); } };
    const h = build({}, bad);
    const r = await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck('a THROWING sweep never fails the login it followed', r.code === 200 && r.body?.success === true);
    const h2 = build({}, null);
    ck('NEGATIVE CONTROL: no watch wired at all is a quiet no-op, not a 500',
      (await call(h2.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } })).code === 200);
  }
  for (const d of tmpDirs) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { } }
}

// ── §5c the sweep's EFFECT, end to end on real stores ─────────────────────
// §5b counts calls. A call count cannot tell you the sweep found anything —
// round 1's merge leg asserted `w.n === 1` and was green while the survivor's
// warning stayed open forever, because the sweep ran against the survivor's
// STALE credential file. These two legs run the REAL AccountManager, the REAL
// UserTodoManager and the REAL watch through the REAL route, and assert on the
// inbox.
console.log('— §5c the immediate sweep RETRACTS, end to end');
{
  const routes = R('src/server/account-usage-routes.js');
  const watch = R('src/server/login-expiry-watch.js');
  const { AccountManager } = R('src/accounts.js');
  const { UserTodoManager } = R('src/user-todos.js');
  const RH = 3600e3, RMIN = 60e3;
  const mkApp = () => {
    const h = { get: new Map(), post: new Map(), patch: new Map(), delete: new Map(), put: new Map() };
    const app = {};
    for (const m of Object.keys(h)) app[m] = (p, ...fns) => h[m].set(p, fns[fns.length - 1]);
    app.use = () => {};
    return { app, h };
  };
  // the account doors answer behind their own landing (src/accounts.js landed, one act after the other): the answer is waited for, a
  // few turns of the loop at most
  const call = async (fn, req = {}) => {
    let code = 200, body = null, said = false;
    const res = { status(c) { code = c; return this; }, json(b) { body = b; said = true; return this; } };
    await fn({ params: {}, query: {}, body: {}, headers: {}, ...req }, res);
    for (let i = 0; i < 200 && !said; i++) await new Promise((r) => setTimeout(r, 5));
    return { code, body };
  };
  const wire = (accounts, w) => {
    const { app, h } = mkApp();
    routes.create({
      app, rootDir: REPO, HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node',
      CLAUDE_SUBSCRIPTION_LOGIN_HELPER: '/tmp/helper.js', activeSessions: new Map(), auth: { enabled: false },
      engine: { clearSealedOrders: () => {} }, serverSetting: () => null, recordUsageAttribution: () => {},
      liveAccountIdSet: () => new Set(), buildClaudeSubscriptionLoginCommand: () => 'claude auth login',
      getAccounts: () => accounts, getHosts: () => null, getMounts: () => null,
      getTelemetry: () => null, getUsageHistory: () => null, getLoginExpiryWatch: () => w,
    });
    return h;
  };
  const putCreds = (dir, id, { exp, email, wiped }) => {
    const d = path.join(dir, 'subs', id);
    fs.mkdirSync(d, { recursive: true, mode: 0o700 });
    const tok = wiped ? { accessToken: '', refreshToken: '', expiresAt: 0 } : { accessToken: 'sk-ant-oat-x', refreshToken: 'sk-ant-ort-x', expiresAt: Date.now() + RH };
    fs.writeFileSync(path.join(d, '.credentials.json'), JSON.stringify({ claudeAiOauth: { ...tok, refreshTokenExpiresAt: exp, scopes: ['user:inference'], subscriptionType: 'max' } }));
    fs.writeFileSync(path.join(d, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, organizationName: 'Org' } }));
  };
  const world = (accts) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lee2e-'));
    fs.mkdirSync(path.join(dir, 'subs'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'accounts.json'), JSON.stringify({ version: 1, accounts: accts }));
    const accounts = new AccountManager({ dataDir: dir, platform: 'linux' });
    const todos = new UserTodoManager({ dataDir: dir, onChange: () => {} });
    const w = watch.create({ accounts, userTodos: todos, dataDir: dir, log: () => {} });
    return {
      dir, accounts, todos, w,
      open: () => todos.snapshot().open,
      cleanup: () => { try { todos.flush(); } catch { } fs.rmSync(dir, { recursive: true, force: true }); },
    };
  };

  // (f) THE REPORTED DEFECT, through the real route: the item about the login
  // you just fixed must be gone by the time the route answers.
  {
    const s = world([{ id: 'sub-000000000101', name: 'Account F', type: 'subscription', backend: 'claude', email: 'account-f@example.com' }]);
    putCreds(s.dir, 'sub-000000000101', { exp: Date.now() - 20 * RMIN, email: 'account-f@example.com', wiped: true });
    await s.accounts.signinFactsSettled(); s.w.sweep();   // B-360d: the timer's own order
    ck('(f) the signed-out member has an OPEN inbox item', s.open().length === 1 && verdictOf(/is signed out/.test(s.open()[0].text)));
    putCreds(s.dir, 'sub-000000000101', { exp: Date.now() + 29 * 24 * RH, email: 'account-f@example.com' }); // the owner re-logs in
    const h = wire(s.accounts, s.w);
    const r = await call(h.post.get('/api/accounts/:id/relogin-finalize'), { params: { id: 'sub-000000000101' } });
    ck('(f) POSTing the real relogin-finalize RETRACTS it (round 1 left it open forever)', s.open().length === 0 && r.body?.outcome === 'same');
    s.cleanup();
  }

  // (g) THE MERGE. The survivor carries the warning; the fresh login lands in a
  // throwaway record and mergeSubscription moves it over. A sweep placed only
  // before the merge reads the survivor's DEAD file and retracts nothing.
  {
    const s = world([{ id: 'sub-000000000121', name: 'Account F', type: 'subscription', backend: 'claude', email: 'account-f@example.com' }]);
    putCreds(s.dir, 'sub-000000000121', { exp: Date.now() - 20 * RMIN, email: 'account-f@example.com', wiped: true });
    await s.accounts.signinFactsSettled(); s.w.sweep();   // B-360d: the timer's own order
    ck('(g) the survivor has an OPEN warning before the Add flow starts', s.open().length === 1);
    const created = s.accounts.createSubscription({ name: 'Account S1' });
    putCreds(s.dir, created.id, { exp: Date.now() + 29 * 24 * RH, email: 'account-f@example.com' });
    const h = wire(s.accounts, s.w);
    const r = await call(h.post.get('/api/accounts/subscription/:id/finalize'), { params: { id: created.id } });
    ck('(g) the auto-merge really folded the record', r.body?.merged === true && r.body?.account?.id === 'sub-000000000121');
    ck("(g) ...and the SURVIVOR's credential file now carries the fresh login", s.accounts.loginStateOf('sub-000000000121').state === 'ok');
    ck('(g) the warning is RETRACTED by the time the route answers (the EFFECT, not the call count)', s.open().length === 0);
    // IDEMPOTENCE, which is what lets the pre-merge sweep stay: a second sweep
    // finds nothing left to do and says nothing.
    const again = s.w.sweep();
    ck('(g) NEGATIVE CONTROL: the sweep is idempotent — a repeat resolves nothing a second time',
      (again.resolved || []).length === 0 && s.open().length === 0 && s.todos.snapshot().resolved.filter((i) => /is signed out/.test(i.text)).length === 1);
    s.cleanup();
  }
}

// (§6 ban-safety: MOVED to the fast scripts/test-login-expiry-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)

// ── §7 the chip, measured in a real browser at 375×667 ───────────────────
// The chip is built by the REAL exported helper (esbuild → a classic script)
// and dropped into a real .acct-key-row under the REAL stylesheet, because
// "it looks fine" from reading HTML is exactly the claim this project has been
// wrong about twice (an unsized inline SVG that ate a whole mobile row; a
// measurement that counted offsetHeight instead of looking).
console.log('— §7 the chip at 375x667 (headless chrome)');
{
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) {
    // SKIP WITH A REASON, never a silent green.
    console.log('  SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})');
  } else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lchip-'));
    const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')], bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
    fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'style.css'));
    const row = (name, ident, chipVar) => '<div class="acct-key-row"><span class="acct-type-icon"></span>'
      + '<span class="acct-key-main"><span class="acct-key-name">' + name + '</span><span class="acct-key-tail">' + ident + '</span>'
      + '<span class="acct-key-extra">\' + ' + chipVar + ' + \'</span></span>'
      + '<span class="acct-key-actions"><button class="acct-icon"></button><button class="acct-icon"></button></span></div>';
    const html = '<!doctype html><html data-theme="dark"><head><meta charset="utf-8">'
      // WITHOUT this meta, a mobile emulation lays the page out at Chrome's
      // 980px legacy fallback and every "375px" number below would be a lie —
      // index.html carries the same tag, so this fixture matches the product.
      + '<meta name="viewport" content="width=device-width, initial-scale=1">'
      + '<link rel="stylesheet" href="./style.css"></head>\n'
      + '<body><div id="mount" class="acct-list" style="width:100%"></div><script src="./ma.js"></script><script>\n'
      + 'const H = 3600e3, NOW = Date.now();\n'
      + "const A = (id, name, ls) => ({ id, name, type: 'subscription', loginState: ls });\n"
      + 'window.chips = {\n'
      + "  ok: MA.loginExpiryChipHtml(A('sub-00000000012b', 'Account K', { state: 'ok', msLeft: 9 * 24 * H, refreshExpiresAt: NOW + 9 * 24 * H })),\n"
      + "  unknown: MA.loginExpiryChipHtml(A('sub-00000000012c', 'No claim', { state: 'unknown', msLeft: null, refreshExpiresAt: null })),\n"
      + "  none: MA.loginExpiryChipHtml({ id: 's2b', name: 'Account N1', type: 'subscription' }),\n"
      + "  expiring: MA.loginExpiryChipHtml(A('sub-00000000012d', 'Account P-01', { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: NOW + 17 * H })),\n"
      + "  expired: MA.loginExpiryChipHtml(A('sub-00000000012e', 'Account O', { state: 'expired', msLeft: -4 * H, refreshExpiresAt: NOW - 4 * H })),\n"
      + "  out: MA.loginExpiryChipHtml(A('sub-00000000012f', 'Wiped', { state: 'logged-out', msLeft: -9 * H, refreshExpiresAt: NOW - 9 * H })),\n"
      + "  pool: MA.loginExpiryChipHtml({ id: 'pool-000000000100', name: 'Pool one', type: 'pooled', pooled: true, loginState: { state: 'expiring', msLeft: 40 * 60e3, refreshExpiresAt: NOW + 40 * 60e3, worstId: 'sub-00000000012d', worstName: 'Account P-01' } }),\n"
      + "  host: MA.loginExpiryChipHtml(A('sub-00000000012d', 'Account P-01', { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: NOW + 17 * H }), { local: false }),\n"
      + "  hostDead: MA.loginExpiryChipHtml(A('sub-00000000012e', 'Account O', { state: 'expired', msLeft: -4 * H, refreshExpiresAt: NOW - 4 * H }), { local: false }),\n"
      + "  xss: MA.loginExpiryChipHtml({ id: '\"><img src=x onerror=alert(1)>', name: 'x', type: 'subscription', loginState: { state: 'expiring', msLeft: 2 * H, refreshExpiresAt: NOW + 2 * H, worstName: '<b>evil</b>' } }),\n"
      + '};\n'
      + "document.getElementById('mount').innerHTML =\n"
      + "  '" + row('Account P-01', 'you@example.com &middot; max', 'window.chips.expiring') + "' +\n"
      + "  '" + row('Account O', 'old@example.com &middot; max', 'window.chips.expired') + "' +\n"
      + "  '" + row('Pool one', '&rarr; Account P-01', 'window.chips.pool') + "';\n"
      + '<' + '/script></body></html>'; // split so THIS file's own parser never sees a close tag; the fixture gets the real one
    fs.writeFileSync(path.join(dir, 'fixture.html'), html);
    const CDP_PORT = await freePort(); // per-process (scripts/scratch.mjs)
    const profile = path.join(dir, 'chrome');
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=375,667', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      // EVERY browser interaction is time-boxed. A gate suite that can hang
      // forever on a loaded machine is worse than one that fails: this leg
      // shares the box with dozens of other headless chromes here, and the
      // first version of it sat at 198s with nothing printed.
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up on the devtools port');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let seq = 0; const pend = new Map(); const jsErrors = [];
      sock.on('message', (d) => { const m = JSON.parse(d);
        if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
        if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const evalJs = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE }); await cdp('Page.navigate', { url: 'file://' + path.join(dir, 'fixture.html') });
      await sleep(1200);
      // AFTER the navigation: an override set on about:blank does not survive
      // it, and a measurement taken at the window's real width would be a
      // "375x667" assert that never saw 375 px (the vw assert below is what
      // makes that impossible to ship again).
      await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 667, deviceScaleFactor: 2, mobile: true });
      await sleep(400);
      const chips = await evalJs('window.chips');
      if (!chips) throw new Error('the fixture never produced window.chips (esbuild bundle failed to run?)');
      ck('BROWSER: an ok / unknown / absent login draws NO chip (only a real deadline speaks)', chips.ok === '' && chips.unknown === '' && chips.none === '');
      ck('BROWSER: expiring / expired / logged-out each draw one', gateOf(/login expires in 17 h/.test(chips.expiring)) && gateOf(/login expired/.test(chips.expired)) && verdictOf(/login signed out/.test(chips.out)));
      ck('BROWSER: a host section shows only the DEAD state (an expiry warning about this machine there would be noise)', chips.host === '' && chips.hostDead !== '');
      ck("BROWSER: a pool's chip names the member that earned it and re-logs THAT member in", gateOf(/Account P-01/.test(chips.pool)) && verdictOf(/data-relogin="sub-00000000012d"/.test(chips.pool)));
      ck('BROWSER: XSS - the account id and the member name are escaped in the attribute and the text', !/<img src=x/.test(chips.xss) && gateOf(/data-relogin="&quot;&gt;&lt;img/.test(chips.xss)) && verdictOf(/&lt;b&gt;evil/.test(chips.xss)));
      const m = await evalJs(`(() => {
        const rows = [...document.querySelectorAll('.acct-key-row')];
        const chip = rows[0].querySelector('.acct-login-chip');
        if (!chip) return { err: 'no chip in the first row' };
        const svg = chip.querySelector('svg');
        const cr = chip.getBoundingClientRect(), sr = svg.getBoundingClientRect();
        const extra = rows[0].querySelector('.acct-key-extra').getBoundingClientRect();
        return { vw: innerWidth, chip: { w: cr.width, h: cr.height, right: cr.right, top: cr.top },
          svg: { w: sr.width, h: sr.height }, extraH: extra.height,
          rowsH: rows.map((r) => r.getBoundingClientRect().height),
          cursor: getComputedStyle(chip).cursor,
          colorDead: getComputedStyle(rows[1].querySelector('.acct-login-chip')).color,
          colorWarn: getComputedStyle(chip).color,
          hit: document.elementFromPoint(cr.left + cr.width / 2, cr.top + cr.height / 2)?.closest('.acct-login-chip') != null };
      })()`);
      if (m.err) throw new Error(m.err);
      ck('BROWSER: viewport is really 375 CSS px (' + m.vw + ')', m.vw === 375);
      ck('BROWSER: the SVG is 10x10, not viewBox-sized (' + Math.round(m.svg.w) + 'x' + Math.round(m.svg.h) + ') - the row-eating shape', Math.round(m.svg.w) === 10 && Math.round(m.svg.h) === 10);
      ck('BROWSER: the chip stays inside the viewport at 375px (right edge ' + Math.round(m.chip.right) + ')', m.chip.right <= 375);
      ck('BROWSER: it is one line, not a stack (chip ' + Math.round(m.chip.h) + 'px inside a ' + Math.round(m.extraH) + 'px extras line)', m.chip.h <= 20 && m.extraH <= 22);
      ck('BROWSER: rows stay row-sized with the chip present (' + m.rowsH.map((h) => Math.round(h)).join('/') + 'px)', verdictOf(m.rowsH.every((h) => h > 20 && h < 90)));
      ck('BROWSER: it reads as clickable and the centre of it actually hits the chip', m.cursor === 'pointer' && m.hit === true);
      ck('BROWSER: theme colours only - dead is the red var, expiring the warn var, and they differ (' + m.colorDead + ' vs ' + m.colorWarn + ')', gateOf(/^rgb/.test(m.colorDead)) && gateOf(/^rgb/.test(m.colorWarn)) && m.colorDead !== m.colorWarn);
      ck('BROWSER: no JS error while rendering', jsErrors.length === 0);
      try { sock.close(); } catch { }
    } catch (e) {
      fail++; console.error('  ✗ BROWSER: the 375x667 measurement could not run - ' + e.message);
    } finally {
      try { chrome.kill('SIGKILL'); } catch { }
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
    }
  }
}

console.log('— §8 the LAPSED chip at the owner\'s width (1000 px panel, zh, headless chrome; lane lapsed-chip-size 2026-10-09)');
{
  // The owner's screenshot: a ~190 px red clock above "订阅自 … 起已失效 · 重新检查". Three real rows (a login-expiring
  // account, a LAPSED subscription, a pool) drawn by the REAL renderers + style.css; the CONTROL draws the same rows
  // with the BASE shape (rosterSvg without width/height, no .acct-serve-chip rule) and must see the column-wide clock.
  // LAPSED_CHIP_SHOTS=<dir> also writes after.png / before.png of the panel. The column gets a definite width:
  // .acct-list is an inline-size container, so a fit-content parent would size it to 0.
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) {
    console.log('  SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})');
  } else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lapsed-'));
    const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    const maSrc = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8'), cssSrc = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
    const maBase = maSrc.replace(/(const rosterSvg = [^\n]*?)<svg width="14" height="14" /, '$1<svg '), cssBase = cssSrc.replace(/\n\.acct-serve-chip[^\n]*/g, '');
    const opts = { bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] };
    await esbuild.build({ ...opts, entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')], outfile: path.join(dir, 'ma-after.js') });
    await esbuild.build({ ...opts, stdin: { contents: maBase, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js' }, outfile: path.join(dir, 'ma-before.js') });
    fs.writeFileSync(path.join(dir, 'style-after.css'), cssSrc); fs.writeFileSync(path.join(dir, 'style-before.css'), cssBase);
    function pageMain() { // runs IN the page
      const H = 3600e3, NOW = Date.now(), I = MA.ROSTER_ICONS;
      const row = (a, icon, ident, login) => '<div class="acct-key-row" data-id="' + a.id + '"><span class="acct-type-icon">' + icon + '</span>'
        + '<span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">' + a.name + '</span><span class="acct-key-tail">' + ident + '</span></span>'
        + MA.acctExtrasHtml({ login }) + '</span><span class="acct-usage-cell"></span>'
        + '<span class="acct-key-actions"><button class="acct-icon acct-def">' + I.STAR_O + '</button><button class="acct-icon acct-menu">' + I.DOTS + '</button></span></div>';
      const exp = { id: 'sub-00000000012d', name: 'Account P-01', type: 'subscription', loginState: { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: NOW + 17 * H } };
      const lap = { id: 'sub-000000000130', name: 'Account U', type: 'subscription', serve: { state: 'lapsed', since: NOW - 15 * H, why: 'Canceled' } };
      const pool = { id: 'pool-000000000100', name: 'Pool two', type: 'pooled', pooled: true };
      document.getElementById('mount').innerHTML = row(pool, I.POOL, '→ Account U', '')
        + row(exp, I.CROWN, 'you@example.com · max', MA.loginExpiryChipHtml(exp))
        + row(lap, I.CROWN, 'account-u@example.com · max', MA.serveLapsedChipHtml(lap, { mode: 'manual', pooled: true }));
    }
    for (const k of ['after', 'before']) fs.writeFileSync(path.join(dir, k + '.html'), '<!doctype html><html data-theme="dark"><head><meta charset="utf-8">'
      + '<meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./style-' + k + '.css"></head>\n'
      + '<body><div id="panel" class="ob-backend acct-section acct-roster" style="width:1000px"><div style="flex:1; width:100%"><div id="mount" class="acct-list"></div></div></div>'
      + '<script src="./ma-' + k + '.js"></script><script>(' + pageMain + ')();<' + '/script></body></html>');
    const CDP_PORT = await freePort();
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=1100,760', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up on the devtools port');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let seq = 0; const pend = new Map(); const jsErrors = [];
      sock.on('message', (d) => { const m = JSON.parse(d);
        if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
        if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const evalJs = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "try { localStorage.setItem('vibespace.lang', 'zh'); } catch {}" });
      const measure = async (k) => {
        await cdp('Page.navigate', { url: 'file://' + path.join(dir, k + '.html') });
        await sleep(1200);
        await cdp('Emulation.setDeviceMetricsOverride', { width: 1100, height: 760, deviceScaleFactor: 1, mobile: false });
        await sleep(300);
        const m = await evalJs(`(() => {
          const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { w: r.width, h: r.height, top: r.top, left: r.left, right: r.right, bottom: r.bottom }; };
          const lap = document.querySelector('[data-id="sub-000000000130"] .acct-serve-chip'), login = document.querySelector('[data-id="sub-00000000012d"] .acct-login-chip');
          const tops = new Set(); // the chip's TEXT line boxes (the svg is not a line of text)
          for (const n of lap ? lap.childNodes : []) if (n.nodeType === 3 && n.textContent.trim()) { const range = document.createRange(); range.selectNodeContents(n); for (const r of range.getClientRects()) if (r.width > 0) tops.add(Math.round(r.top)); }
          const lines = tops.size;
          return { lap: box(lap), lapSvg: box(lap?.querySelector('svg')), lapText: lap?.textContent || '', lapLines: lines,
            loginSvg: box(login?.querySelector('svg')), poolSvg: box(document.querySelector('[data-id="pool-000000000100"] .acct-type-icon svg')),
            rowsH: [...document.querySelectorAll('.acct-key-row')].map((r) => r.getBoundingClientRect().height), panel: box(document.getElementById('panel')),
            recheck: lap?.getAttribute('data-serve-recheck') };
        })()`);
        if (process.env.LAPSED_CHIP_SHOTS && m.panel) {
          const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: 1020, height: Math.ceil(m.panel.bottom) + 12, scale: 1 } });
          fs.writeFileSync(path.join(process.env.LAPSED_CHIP_SHOTS, k + '.png'), Buffer.from(shot.data, 'base64'));
        }
        return m;
      };
      const a = await measure('after'), b = await measure('before');
      const r = (x) => x ? Math.round(x.w) + 'x' + Math.round(x.h) : 'none';
      ck('BROWSER §8: the rows rendered in zh (' + JSON.stringify(a.lapText.slice(0, 40)) + ') with the Re-check verb kept on the account', gateOf(/订阅/.test(a.lapText)) && a.recheck === 'sub-000000000130');
      ck('BROWSER §8: the lapsed chip\'s clock is a small icon (' + r(a.lapSvg) + ' ≤ 12x12), not the column', !!a.lapSvg && a.lapSvg.w <= 12 && a.lapSvg.h <= 12 && a.lapSvg.w >= 8);
      ck('BROWSER §8: its text sits on ONE line beside the clock (' + a.lapLines + ' line, chip ' + r(a.lap) + ')', a.lapLines === 1 && a.lap.h <= 20 && a.lapSvg.top >= a.lap.top - 1 && a.lapSvg.bottom <= a.lap.bottom + 1);
      ck('BROWSER §8: the login chip is unchanged (10x10: ' + r(a.loginSvg) + ') and the pool row\'s icon keeps 14 px (' + r(a.poolSvg) + ')', r(a.loginSvg) === '10x10' && r(a.poolSvg) === '14x14');
      ck('BROWSER §8: every row stays row-sized (' + a.rowsH.map((h) => Math.round(h)).join('/') + ' px)', a.rowsH.length === 3 && verdictOf(a.rowsH.every((h) => h > 20 && h < 60)));
      ck('BROWSER §8 CONTROL: the BASE shape draws the owner\'s column-wide clock (' + r(b.lapSvg) + ' > 100 px) and a tall row (' + b.rowsH.map((h) => Math.round(h)).join('/') + ' px)', !!b.lapSvg && b.lapSvg.w > 100 && Math.max(...b.rowsH) > 100);
      ck('BROWSER §8: no JS error while rendering', jsErrors.length === 0);
      try { sock.close(); } catch { }
    } catch (e) {
      fail++; console.error('  ✗ BROWSER §8: the lapsed-chip measurement could not run - ' + e.message);
    } finally {
      try { chrome.kill('SIGKILL'); } catch { }
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
    }
  }
}

console.log('— §9 the account rows at the owner\'s PHONE width (215 / 180 px, headless chrome; lane accounts-rows-narrow 2026-10-13)');
{
  // The owner's phone: a ~215 px rail panel drew every name as ONE character and the login chip one character per line
  // (the fixed cells kept their width, .acct-key-main {flex: 1 1 0} shrank to ~7 px). Below the 280 px rung the row
  // STACKS (style.css "BELOW THE PILL RUNG THE ROW STACKS"). Seven rows built from the REAL helpers (usage pill, credits
  // chip, reset chip, login chips incl. a pool's dead member) + the real style.css; the CONTROL is the same page with the
  // rung's block cut out (the base). ≥ 340 px must stay pixel-identical (screenshots compared byte for byte).
  // ACCT_ROWS_SHOTS=<dir> writes before-/after-<w>.png at 180/215/260/340/420.
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) {
    console.log('  SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})');
  } else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-acctrows-'));
    const stubBuildVersion = { name: 'stub-build-version', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'build-version', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')], bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBuildVersion] });
    const cssSrc = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
    const cssBase = cssSrc.replace(/\n\/\* BELOW THE PILL RUNG THE ROW STACKS[\s\S]*?\n@container \(max-width: 280px\) \{[\s\S]*?\n\}\n/, '\n');
    ck('§9 the control cut the stacked-row rung out of style.css (' + (cssSrc.length - cssBase.length) + ' chars)', cssBase.length < cssSrc.length - 1000 && !/@container \(max-width: 280px\)/.test(cssBase));
    fs.writeFileSync(path.join(dir, 'style-after.css'), cssSrc); fs.writeFileSync(path.join(dir, 'style-before.css'), cssBase);
    function pageMain() { // runs IN the page (Date.now frozen by an earlier script: the pill's countdown token is stable)
      const H = 3600e3, NOW = Date.now(), I = MA.ROSTER_ICONS;
      class Host {} MA.installManageAgents(Host); const app = new Host();
      const u = (a, b) => ({ fetchedAt: NOW, fiveHour: { utilization: a, resetsAt: Math.round((NOW + 2 * H) / 1000) }, sevenDay: { utilization: b, resetsAt: Math.round((NOW + 50 * H) / 1000) } });
      const slot = (uu) => { const s = document.createElement('span'); s.className = 'acct-credits-slot'; MA.patchCreditsSlot(s, MA.creditsChipFor(uu)); return s.outerHTML; };
      const row = (o) => '<div class="acct-key-row" data-id="' + o.id + '"><span class="acct-type-icon">' + o.icon + '</span>'
        + '<span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">' + o.name + '</span><span class="acct-key-tail">' + o.ident + '</span>'
        + (o.usage ? slot(o.usage) : '') + (o.reset ? '<span class="acct-reset-slot">' + o.reset + '</span>' : '') + '</span>' + (o.extras || '') + '</span>'
        + '<span class="acct-usage-cell">' + (o.usage ? app._acctUsageHtml(o.usage) : '') + '</span>'
        + '<span class="acct-key-actions"><button class="acct-icon acct-def">' + I.STAR_O + '</button><button class="acct-icon acct-menu">' + I.DOTS + '</button></span></div>';
      const pool = { id: 'pool-000000000100', loginState: { state: 'logged-out', worstId: 'sub-000000000131', worstName: 'Account X' } };
      const exp = { id: 'sub-00000000012d', loginState: { state: 'expiring', msLeft: 12 * H, refreshExpiresAt: NOW + 12 * H } };
      const credit = { ...u(0.62, 0.4), overage: { inUse: true, asOf: NOW } };
      const rows = [ // every name is 12 characters
        { id: '__global__', icon: I.GLOBE, name: 'Account G-01', ident: 'owner@example.com', usage: u(0.2, 0.1) },
        { id: 'pool-000000000100', icon: I.POOL, name: 'Pool one 001', ident: '→ Account P-01', usage: u(0.45, 0.3), extras: MA.acctExtrasHtml({ login: MA.loginExpiryChipHtml(pool) }) },
        { id: 'sub-00000000012d', icon: I.CROWN, name: 'Account P-01', ident: 'account-p01@example.com · max', usage: credit, reset: MA.resetChipHtml({ count: 2, canUse: false }, { key: 'sub-00000000012d', disabledWhy: 'only /limit-reset' }), extras: MA.acctExtrasHtml({ login: MA.loginExpiryChipHtml(exp) }) },
        { id: 'sub-00000000012e', icon: I.CROWN, name: 'Account T-01', ident: 'account-t01@example.com · team', usage: { ...u(0.5, 1), sevenDay: { utilization: 1, resetsAt: Math.round((NOW + 167 * H) / 1000) } }, reset: MA.resetChipHtml({ count: 1, canUse: true }, { key: 'sub-00000000012e' }) },
        { id: 'sub-00000000012f', icon: I.CROWN, name: 'Account B-02', ident: 'account-b02@example.com · pro', usage: { ...u(0.05, 0.02), fiveHour: { utilization: 1, resetsAt: Math.round((NOW + 119 * 60e3) / 1000) } } },
        { id: 'sub-000000000131', icon: I.CROWN, name: 'Account X-01', ident: 'account-x@example.com · max', extras: MA.acctExtrasHtml({ login: MA.loginExpiryChipHtml({ id: 'sub-000000000131', loginState: { state: 'logged-out' } }) }) },
        { id: 'acct-000000000109', icon: I.KEY, name: 'Account K-01', ident: 'sk-ant-…a1b2' },
      ];
      document.getElementById('mount').innerHTML = rows.map(row).join('');
      window.clicks = [];
      document.addEventListener('click', (e) => { const hit = e.target.closest('.acct-def, .acct-menu, [data-relogin]'); window.clicks.push((e.target.closest('.acct-key-row')?.dataset.id || '-') + ':' + (hit ? (hit.dataset.relogin ? 'relogin=' + hit.dataset.relogin : hit.classList.contains('acct-def') ? 'star' : 'menu') : '-')); });
    }
    const page = (k, w) => '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="./style-' + k + '.css"></head>'
      + '<body style="margin:0"><div class="rail-panel"><div id="panel" class="ob-backend acct-section acct-roster" style="width:max-content"><div style="flex:1; width:' + w + 'px"><div id="mount" class="acct-list"></div></div></div></div>'
      + '<script>Date.now = () => 1791860000000;</' + 'script><script src="./ma.js"></script><script>(' + pageMain + ')();</' + 'script></body></html>';
    const CDP_PORT = await freePort();
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up on the devtools port');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let seq = 0; const pend = new Map(); const jsErrors = [];
      sock.on('message', (d) => { const m = JSON.parse(d);
        if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; }
        if (m.method === 'Runtime.exceptionThrown') jsErrors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const evalJs = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      await cdp('Emulation.setDeviceMetricsOverride', { width: 600, height: 1700, deviceScaleFactor: 2, mobile: false });
      const render = async (k, w) => {
        fs.writeFileSync(path.join(dir, 'p.html'), page(k, w));
        await cdp('Page.navigate', { url: 'file://' + path.join(dir, 'p.html') });
        for (let i = 0; i < 50 && !(await evalJs('!!window.clicks').catch(() => false)); i++) await sleep(100);
        await sleep(150);
        const m = await evalJs(`(() => {
          const list = document.querySelector('.acct-list'), p = document.getElementById('panel').getBoundingClientRect();
          const rows = [...document.querySelectorAll('.acct-key-row')].map((r) => {
            const nm = r.querySelector('.acct-key-name'), tn = nm.firstChild, lim = nm.getBoundingClientRect().left + nm.clientWidth; let vis = 0;
            for (let i = 0; i < tn.length; i++) { const rg = document.createRange(); rg.setStart(tn, i); rg.setEnd(tn, i + 1); if (rg.getBoundingClientRect().right <= lim + 0.5) vis++; }
            const chip = r.querySelector('.acct-login-chip'); let lineH = 0;
            if (chip) for (const n of chip.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const rg = document.createRange(); rg.selectNodeContents(n); lineH = Math.max(lineH, rg.getClientRects()[0]?.height || 0); }
            const c = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
            return { id: r.dataset.id, nameW: nm.clientWidth, vis, len: tn.length, chipH: chip ? chip.getBoundingClientRect().height : null, lineH,
              star: c(r.querySelector('.acct-def')), menu: c(r.querySelector('.acct-menu')), chip: c(chip), relogin: chip?.dataset.relogin || null };
          });
          return { listW: list.clientWidth, scrollW: list.scrollWidth, rows, clip: { x: 0, y: 0, width: Math.ceil(p.right), height: Math.ceil(p.bottom) } };
        })()`);
        const shot = (await cdp('Page.captureScreenshot', { format: 'png', clip: { ...m.clip, scale: 1 } })).data;
        if (process.env.ACCT_ROWS_SHOTS) fs.writeFileSync(path.join(process.env.ACCT_ROWS_SHOTS, k + '-' + w + '.png'), Buffer.from(shot, 'base64'));
        return { ...m, shot };
      };
      const click = async ([x, y]) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
      const sum = (m) => m.rows.map((r) => r.id + ' ' + r.nameW + 'px/' + r.vis + 'ch' + (r.chipH != null ? ' chip ' + Math.round(r.chipH) + 'px' : '')).join(', ');
      for (const w of [215, 180]) {
        const a = await render('after', w);
        ck('BROWSER §9 @' + w + ': every name keeps ≥ 60 px and ≥ 6 of its 12 characters (' + sum(a) + ')', a.rows.length === 7 && verdictOf(a.rows.every((r) => r.len === 12 && r.nameW >= 60 && r.vis >= 6)));
        const chips = a.rows.filter((r) => r.chipH != null);
        ck('BROWSER §9 @' + w + ': each login chip wraps at words — ≤ 2 lines tall (' + chips.map((r) => Math.round(r.chipH) + '/' + Math.round(r.lineH)).join(', ') + ' px chip/line)', chips.length === 3 && verdictOf(chips.every((r) => r.lineH > 0 && r.chipH <= 2 * r.lineH + 1)));
        ck('BROWSER §9 @' + w + ': no horizontal overflow (.acct-list scroll ' + a.scrollW + ' ≤ client ' + a.listW + ')', a.scrollW <= a.listW && a.listW === w);
        await evalJs('window.clicks = []');
        const want = [];
        for (const r of a.rows) { await click(r.star); want.push(r.id + ':star'); await click(r.menu); want.push(r.id + ':menu'); if (r.chip) { await click(r.chip); want.push(r.id + ':relogin=' + r.relogin); } }
        const got = await evalJs('window.clicks');
        ck('BROWSER §9 @' + w + ': the star / ⋯ / re-login chip clicks land on their own row (' + got.length + ' clicks)', JSON.stringify(got) === JSON.stringify(want) || verdictOf(console.error('    got ' + JSON.stringify(got) + '\n    want ' + JSON.stringify(want))));
        const b = await render('before', w);
        ck('BROWSER §9 CONTROL @' + w + ': the BASE squeezes the name column (min ' + Math.min(...b.rows.map((r) => r.nameW)) + ' px, ' + Math.min(...b.rows.map((r) => r.vis)) + ' ch) and draws a chip per character (max ' + Math.round(Math.max(...b.rows.map((r) => r.chipH || 0))) + ' px) — ' + sum(b), gateOf(b.rows.some((r) => r.nameW < 60 || r.vis < 6)) && verdictOf(b.rows.some((r) => (r.chipH || 0) > 2 * (r.lineH || 99))));
      }
      for (const w of [420, 340]) {
        const a = await render('after', w), b = await render('before', w);
        ck('BROWSER §9 @' + w + ': at/above the pill rung the panel is PIXEL-IDENTICAL to the base (' + a.clip.width + 'x' + a.clip.height + ' png, ' + a.shot.length + ' b64 chars)', a.shot === b.shot && a.clip.height === b.clip.height);
      }
      if (process.env.ACCT_ROWS_SHOTS) for (const w of [260]) { await render('after', w); await render('before', w); }
      ck('BROWSER §9: no JS error while rendering', jsErrors.length === 0 || verdictOf(console.error('    ' + jsErrors.join('\n    '))));
      try { sock.close(); } catch { }
    } catch (e) {
      fail++; console.error('  ✗ BROWSER §9: the narrow-row measurement could not run - ' + e.message);
    } finally {
      try { chrome.kill('SIGKILL'); } catch { }
      try { fs.rmSync(dir, { recursive: true, force: true }); } catch { }
    }
  }
}

// §10 LOGIN × LONG-LIVED TOKEN — two facts (2026-10-13, owner: "都绑定长期token了，怎么还提示过期").
// The owner's row: an OAuth login whose refresh deadline passed 3 days ago, and a long-lived token
// minted 5 days ago (valid ~360 days more). The base verdict called it 'expired' (red chip "every
// session on this account fails", For-you urgent) while its sessions could run on the token.
// A row lives by the better fact; only the quota refresh needs the login; a POOL slot reads the file.
console.log('— §10 login × long-lived token (oat-only)');
{
  const D = 86400e3, TTL = 365 * D;
  const OWNER = creds({ ...LIVE, refreshTokenExpiresAt: NOW - 3 * D });            // tokens present, deadline past
  const WIPED = creds({ accessToken: '', refreshToken: '', refreshTokenExpiresAt: NOW - 9 * H, scopes: ['user:inference'] });
  const oatOf = (mintedAgo) => ({ present: true, validUntil: NOW - mintedAgo + TTL });
  const o1 = loginState(OWNER, NOW, { oat: oatOf(5 * D) });
  ck('owner shape (expired login + oat minted 5 d ago) ⇒ oat-only, msLeft = the TOKEN\'s time left', o1.state === 'oat-only' && o1.login === 'expired' && o1.oatValidUntil === NOW - 5 * D + TTL && o1.msLeft === TTL - 5 * D && o1.refreshExpiresAt === NOW - 3 * D);
  ck('...not in DEAD_STATES: usable, a switch target, ranked below an equal ok (1), no block reason', !LE.DEAD_STATES.includes('oat-only') && gateOf(loginUsable(o1)) && gateOf(loginSwitchTarget(o1)) && loginRank(o1) === 1 && loginBlockReason(o1) === null);
  const o2 = loginState(WIPED, NOW, { oat: oatOf(5 * D) });
  ck('logged-out (wiped) + valid oat ⇒ oat-only (login: logged-out)', o2.state === 'oat-only' && o2.login === 'logged-out');
  const o3 = loginState(OWNER, NOW, { oat: oatOf(TTL + 2 * H) });
  ck('expired login + EXPIRED oat ⇒ the old dead state, carrying oatExpired + the token\'s end', o3.state === 'expired' && o3.oatExpired === true && o3.oatValidUntil === NOW - 2 * H && !loginUsable(o3));
  ck('live login + oat ⇒ the login speaks (ok); no oat / absent present ⇒ unchanged', loginState(creds({ ...LIVE, refreshTokenExpiresAt: NOW + 9 * D }), NOW, { oat: oatOf(D) }).state === 'ok'
    && loginState(OWNER, NOW).state === 'expired' && loginState(OWNER, NOW, { oat: { present: false, validUntil: NOW + D } }).state === 'expired');
  // the TOKEN's ladder: the same 24h / 1h / expired rungs, plus the LOW 'oat-only' rung first
  const at = (ms) => loginState(OWNER, NOW, { oat: { present: true, validUntil: NOW + ms } });
  ck('ladder: 300 d left ⇒ oat-only rung · 20 h ⇒ 24h · 40 min ⇒ 1h · gone ⇒ expired', warnStageFor(at(300 * D)) === 'oat-only' && warnStageFor(at(20 * H)) === '24h' && warnStageFor(at(40 * MIN)) === '1h' && warnStageFor(o3) === 'expired');
  ck('WARN_STAGES = oat-only, 24h, 1h, expired (most lenient first)', LE.WARN_STAGES.join() === 'oat-only,24h,1h,expired');
  ck('ledgerExp: oat-only counts the token; both dead ⇒ the LATER death; a plain login ⇒ its own deadline', LE.ledgerExp(o1) === o1.oatValidUntil && LE.ledgerExp(o3) === NOW - 2 * H
    && LE.ledgerExp(loginState(OWNER, NOW)) === NOW - 3 * D && LE.ledgerExp(loginState(OWNER, NOW, { oat: { present: true, validUntil: NOW - 9 * D } })) === NOW - 3 * D);
  const rw = reviewWarnings(o3, { exp: o1.oatValidUntil === o3.oatValidUntil ? o3.oatValidUntil : NOW - 2 * H, sent: ['oat-only', '24h', '1h'] }, NOW, { watchingSince: NOW - 30 * D });
  ck('the token dying NOW behind a login dead for days is news, not "pre-existing" (keyed by the token)', rw.emit === 'expired' && !rw.suppressed);

  // THE ROW (accounts.loginStateOf) vs THE SLOT ({ slot: true }) — the REAL method on a stub `this`
  const { AccountManager } = R('src/accounts.js');
  const AM = AccountManager.prototype;
  const recs = { 'sub-00000000011f': { id: 'sub-00000000011f', name: 'Account X', type: 'subscription', backend: 'claude', oatEnc: 'x', oatMintedAt: NOW - 5 * D }, 'sub-00000000011b': { id: 'sub-00000000011b', name: 'Account P1', type: 'subscription', backend: 'claude' } };
  const files = { 'sub-00000000011f': OWNER, 'sub-00000000011b': OWNER };
  const fake = { OAT_TTL_MS: TTL, get: (id) => recs[id], _acctBackend: (a) => a.backend, _acctType: (a) => a.type, _acctDir: (be, id) => id,
    _credsOf: () => ({ longLivedToken: true, loginState: (dir, t) => loginState(files[dir], t) }), _oatFact: AM._oatFact, poolLoginState: () => null };
  const row = AM.loginStateOf.call(fake, 'sub-00000000011f', NOW), slot = AM.loginStateOf.call(fake, 'sub-00000000011f', NOW, { slot: true });
  ck('accounts.loginStateOf (the ROW): owner shape ⇒ oat-only; { slot: true } ⇒ expired (a pooled CLI reads the file)', row.state === 'oat-only' && slot.state === 'expired');
  ck('...a row with no token keeps its dead verdict', AM.loginStateOf.call(fake, 'sub-00000000011b', NOW).state === 'expired');
  const src = (p) => fs.readFileSync(path.join(REPO, p), 'utf8');
  // (the loginStateOf census: MOVED to the fast scripts/test-login-expiry-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)
  const pp = await import(path.join(REPO, 'src/lib/pool-priority-model.js'));
  ck('pool editor (memberState): an oat-only member is login-expired there (the pool cannot use the token)', pp.memberState({ loginState: { state: 'oat-only' } }).code === 'login-expired');

  // SPAWN: a dead dir login + a valid token spawns ON THE TOKEN (the chip's promise is true)
  const spawnFake = { ...fake, _state: {}, _credsOf: () => ({ longLivedToken: true, spawnForm: 'securestorage', spawnEnvVar: 'CLAUDE_SECURESTORAGE_CONFIG_DIR', loginState: (dir, t) => loginState(files[dir], t) }),
    readSubCreds: () => ({ loggedIn: true }), getOat: () => 'oat-value-fixture', _remoteCreds: () => null, loginStateOf: AM.loginStateOf,
    // the accounts list's held fact (主开发 r3043; asked by the spawn door since the accounts unit's follow): the PRODUCT's own held() and
    // refusal over the two fields they read — `_torn` (torn bytes kept aside) and `_hold` (src/store-read-hold.js): none held here
    held: AM.held, _heldRefusal: AM._heldRefusal, _tornWords: AM._tornWords, _torn: null, _hold: null };
  const sp = AM.resolveForSpawn.call(spawnFake, 'sub-00000000011f');
  ck('resolveForSpawn: expired dir login (still parses loggedIn) + valid oat ⇒ oatOnly on the token', gateOf(sp) && sp.oatOnly === true && sp.localEnv.CLAUDE_CODE_OAUTH_TOKEN === 'oat-value-fixture');
  // THE ACCOUNTS LIST HELD (主开发 r2947 / r3043): while the list could not be read, a start that names an account is refused BY NAME
  // (accounts_unread, the hold's words) before any road — the token is never handed for a list nobody read; the person's own «this
  // machine's login» stays theirs. The hold below is shaped as the helper's public face (held() → {file, code, since}, words())
  let oatAsked = 0;
  const heldFake = { ...spawnFake, getOat: () => { oatAsked++; return 'oat-value-fixture'; },
    _hold: { held: () => ({ file: 'accounts.json', code: 'EIO', since: Date.now() }), words: () => 'the accounts could not be read (EIO) — nothing was changed and nothing starts on another login until they read; VibeSpace reads them again by itself' } };
  const heldTry = (P) => { oatAsked = 0; try { return { r: P.resolveForSpawn.call(heldFake, 'sub-00000000011f'), oat: oatAsked }; } catch (e) { return { code: (e && e.code) || null, msg: String((e && e.message) || ''), oat: oatAsked }; } };
  const hs = heldTry(AM);
  ck('the accounts list HELD: a start on an account is refused by name (accounts_unread, the hold\'s words) — the token is never handed', hs.code === 'accounts_unread' && gateOf(/could not be read \(EIO\)/.test(hs.msg)) && hs.oat === 0);
  ck('...and the person\'s own «this machine\'s login» stays theirs while held: no refusal, the CLI\'s global login', AM.resolveForSpawn.call(heldFake, 'subscription') === null);
  const MUT = mutantCopies('login-expiry', REPO);
  const hx = heldTry(MUT.load('src/accounts.js', anchored(src('src/accounts.js'), "    if (requested !== 'subscription' && this.held()) throw this._heldRefusal('starting a conversation on an account');\n", '', 'the spawn door does not ask the held list'), 'le-held').AccountManager.prototype);
  ck('RED CONTROL (the spawn door does not ask the held list, as the release): the held start goes ON THE TOKEN — red', !hx.code && !!(hx.r && hx.r.oatOnly === true) && hx.oat > 0);
  files['sub-00000000011f'] = creds({ ...LIVE, refreshTokenExpiresAt: Date.now() + 9 * D }); // resolveForSpawn reads the REAL clock
  const sp2 = AM.resolveForSpawn.call(spawnFake, 'sub-00000000011f');
  ck('...a LIVE dir login keeps the dir (hot-swap + full capability), the token only as the remote secret', gateOf(sp2) && !sp2.oatOnly && sp2.localEnv.CLAUDE_SECURESTORAGE_CONFIG_DIR === 'sub-00000000011f' && sp2.secret?.value === 'oat-value-fixture');
  files['sub-00000000011f'] = OWNER;
  // (the authFor pin: MOVED to the fast scripts/test-login-expiry-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)

  // (THE QUOTA REFRESH DOOR's pins and the panel-probe census: MOVED to the fast scripts/test-login-expiry-pins.mjs — lane text-legs, B-94d3: a leg that reads only source text runs in every lane's gate)

  // THE FOR-YOU WATCH: the owner's sequence on a fake clock
  const watch = R('src/server/login-expiry-watch.js');
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-lew-oat-'));
  let clock = NOW, oat = null;
  const filed = [], store = new Map();
  const DIED = creds({ ...LIVE, refreshTokenExpiresAt: NOW - 2 * H }); // died 2 h before the first sweep: inside the stale grace, so it is news
  const accounts = { list: () => ({ accounts: [{ id: 'sub-00000000011f', name: 'Account X', type: 'subscription', backend: 'claude' }] }),
    decisionLoginStateOf: (id, t) => loginState(DIED, t || clock, { oat }) };
  let seq = 0;
  const userTodos = { add: (key, item) => { const it = { id: 'td' + (++seq), sessionKey: key, status: 'open', ...item }; filed.push(it); store.set(it.id, it); return it; }, get: (id) => store.get(id), setStatus: (id, s) => { store.get(id).status = s; } };
  const w = watch.create({ accounts, userTodos, dataDir, now: () => clock, log: () => {} });
  w.sweep();
  ck('watch: the login died with no token ⇒ ONE urgent item', filed.length === 1 && filed[0].urgency === 'urgent');
  oat = { present: true, validUntil: NOW - 5 * D + TTL }; clock += 10 * MIN; w.sweep();
  ck('...a token now carries the row ⇒ ONE LOW item ("keep running … only the usage refresh") and the urgent one retracted', filed.length === 2 && filed[1].urgency === 'low' && gateOf(/keep running on the long-lived token/.test(filed[1].text)) && gateOf(/usage refresh/.test(filed[1].text)) && store.get(filed[0].id).status === 'done');
  clock += 2 * H; w.sweep(); w.sweep();
  ck('...ONCE: more sweeps file nothing', filed.length === 2);
  clock = oat.validUntil - 20 * H; w.sweep();
  ck('the TOKEN\'s 24 h rung: normal, names the token and re-mint', filed.length === 3 && filed[2].urgency === 'normal' && gateOf(/long-lived token for "Account X" ends in/.test(filed[2].text)) && verdictOf(/re-mint/.test(filed[2].text)));
  clock = oat.validUntil - 40 * MIN; w.sweep();
  ck('the TOKEN\'s 1 h rung: high', filed.length === 4 && filed[3].urgency === 'high');
  clock = oat.validUntil + 5 * MIN; w.sweep();
  ck('both dead ⇒ urgent "both ended" (not suppressed as pre-existing — the token died now)', filed.length === 5 && filed[4].urgency === 'urgent' && verdictOf(/both ended/.test(filed[4].text)));
  ck('the oat-only item\'s detail says the two facts and that a pool cannot use the token', gateOf(/Long-lived token valid until/.test(filed[1].detail)) && verdictOf(/a POOL cannot use the token/.test(filed[1].detail)));

  // THE CHIP (real manage-agents.js, real style.css) — words, colour, the pool line; PNGs
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) console.log('  SKIP: no chrome binary on this machine (the chip legs need headless chrome)');
  else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-loat-'));
    const stubBV = { name: 'stub-bv', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    await esbuild.build({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')], bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    // THE ONE WORD (2026-10-14, owner: "这些提示有些多余，直接说仅长期 token 就行了" / "这里为啥没有仅长期 token 的提示了"):
    // RED control = this file with the chip's base sentence back and the fold off — the base's three hints.
    const maSrc = src('src/lib/manage-agents.js');
    const CUT_FOLD = ["export const oatOnlyChipShown = (a, { local = true } = {}) => !!(local && a && a.loginState && a.loginState.state === 'oat-only');", 'export const oatOnlyChipShown = () => false;'];
    const CUT_WORD = ["const label = near ? t('long-lived token only · ends in {left}', { left: escHtml(loginLeftText(ls.msLeft)) })\n      : t('long-lived token only');",
      "const label = near ? t('login expired · long-lived token ends in {left}', { left: escHtml(loginLeftText(ls.msLeft)) })\n      : t('login expired · sessions use the long-lived token; usage refresh needs re-login');"];
    // lane oat-chip-icon (2026-11-12, owner: «让这个长期 token 不要占据备注的空间，变成一个小 icon 或者放到别处。»): a QUIET token
    // (not in its last day, no refusal) is the chip's clock alone — its words are the screen reader's name. CUT_QUIET = the
    // not-in-folder quiet return, cut: the base control draws the base words, the WORDS control draws today's words
    const CUT_QUIET = maSrc.split('\n').find((l) => l.startsWith('    if (!near && !refused) return ') && l.includes('acct-login-quiet')) || '@none@';
    const maBase = maSrc.replace(CUT_FOLD[0], CUT_FOLD[1]).replace(CUT_WORD[0], CUT_WORD[1]).replace(CUT_QUIET + '\n', '');
    const maWords = maSrc.replace(CUT_QUIET + '\n', '');
    ck('the icon control cut the quiet return out of manage-agents.js (its words back on the chip)', CUT_QUIET !== '@none@' && maSrc.split(CUT_QUIET).length === 2 && !maWords.includes(CUT_QUIET));
    ck('the one-word control cut both changes out of manage-agents.js (the fold + the chip word)', gateOf(maSrc.includes(CUT_FOLD[0])) && gateOf(maSrc.includes(CUT_WORD[0])) && !maBase.includes(CUT_FOLD[0]) && !maBase.includes(CUT_WORD[0]));
    await esbuild.build({ stdin: { contents: maBase, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' }, bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma-base.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    // WIRING: the roster row composes exactly these helpers, and the word has exactly two doors (the chip; the ident of a token row with no chip)
    const keyAt = maSrc.indexOf('const keyLines = rosterAccts.map(a => {'), keyEnd = maSrc.indexOf('<div class="acct-key-row', keyAt);
    const keySrc = keyAt > 0 && keyEnd > keyAt ? maSrc.slice(keyAt, keyEnd) : '';
    ck('WIRING: the roster row\'s ident, token tag and chip come from subIdentHtml / oatTagHtml / loginExpiryChipHtml, all with { local: !selectedHost }',
      gateOf(keySrc.includes("? subIdentHtml(a, { email: aEmail || '', hostSub, hostTag: hlTag, local: !selectedHost })")) && gateOf(keySrc.includes('const oatTag = oatTagHtml(a, { local: !selectedHost });')) && gateOf(keySrc.includes('loginExpiryChipHtml(a, { local: !selectedHost })')) && !keySrc.includes("t('long-lived token only") && !keySrc.includes("t('· long-lived token')"));
    ck('CENSUS: t(\'long-lived token only\' has exactly 2 doors in manage-agents.js (the chip; a chipless token row\'s ident) + the chip\'s last-day key once', (maSrc.match(/t\('long-lived token only'\)/g) || []).length === 2 && (maSrc.match(/t\('long-lived token only · ends in \{left\}'/g) || []).length === 1);
    fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'style.css'));
    const NOWB = Date.now();
    const lsRow = JSON.stringify({ ...loginState(OWNER, NOW, { oat: oatOf(5 * D) }), refreshExpiresAt: NOWB - 3 * D, oatValidUntil: NOWB - 5 * D + TTL });
    const lsNear = JSON.stringify({ state: 'oat-only', msLeft: 20 * H, refreshExpiresAt: NOWB - 3 * D, oatValidUntil: NOWB + 20 * H });
    const lsPool = JSON.stringify({ state: 'logged-out', msLeft: -9 * H, refreshExpiresAt: NOWB - 9 * H, worstId: 'sub-00000000011f', worstName: 'Account X', worstOatValidUntil: NOWB + 300 * D });
    const lsOld = JSON.stringify(loginState(OWNER, NOW)); // what the BASE verdict gave the owner's row
    const rowH = (name, chip) => '<div class="acct-key-row"><span class="acct-type-icon"></span><span class="acct-key-main"><span class="acct-key-name">' + name + '</span><span class="acct-key-tail">you@example.com &middot; max</span><span class="acct-key-extra">\' + ' + chip + ' + \'</span></span><span class="acct-key-actions"><button class="acct-icon"></button></span></div>';
      // ROWS A / B (the owner's two screenshots) + the shapes around them, composed like the roster row does
    const fullRows = "const F = (o) => Object.assign({ type: 'subscription', oat: true, oatDaysLeft: 360 }, o); const LS = " + lsRow + ";\n"
      + "const FULL = [['A', F({ id: 'sub-000000000104', name: 'Account W1', loggedIn: false, loginState: LS }), '', true], ['B', F({ id: 'sub-000000000108', name: 'Account H1', loggedIn: true, subscriptionType: 'max', loginState: LS }), 'you@example.com', true],"
      + " ['Ae', F({ id: 'sub-00000000010a', name: 'Account I1', loggedIn: false, loginState: LS }), 'you@example.com', true], ['amber', F({ id: 'sub-00000000010e', name: 'Account O1', loggedIn: true, subscriptionType: 'max', oatDaysLeft: 12, loginState: LS }), 'you@example.com', true],"
      + " ['hostA', F({ id: 'sub-000000000104', name: 'Account W1', loggedIn: false, loginState: LS }), '', false], ['bare', F({ id: 'sub-000000000110', name: 'Account T1', loggedIn: false, loginState: { state: 'unknown' } }), '', true],"
      // lane oat-chip-icon r2: a quiet row with a note (no orphan «·»), a row in the token's LAST DAY (said once)
      + " ['noted', F({ id: 'sub-00000000011b', name: 'Account N2', loggedIn: true, subscriptionType: 'max', loginState: LS, note: '3548 09' }), 'you@example.com', true],"
      + " ['last', F({ id: 'sub-000000000118', name: 'Account L2', loggedIn: true, subscriptionType: 'max', oatDaysLeft: 0.8, loginState: " + lsNear + ", note: '3548 09' }), 'you@example.com', true]];\n"
      + "document.getElementById('full').innerHTML = FULL.map(([k, a, email, local]) => { const chip = MA.loginExpiryChipHtml(a, { local }), oat = MA.oatTagHtml(a, { local });\n"
      + "  return '<div class=\"acct-key-row\" data-k=\"' + k + '\"><span class=\"acct-type-icon\"></span><span class=\"acct-key-main\"><span class=\"acct-key-line\"><span class=\"acct-key-name\">' + a.name + '</span><span class=\"acct-key-tail\">' + MA.subIdentHtml(a, { email, local })"
      + " + '</span></span>' + MA.acctExtrasHtml({ login: chip, oat, oatWarn: !!oat && a.oatDaysLeft <= 30, note: a.note ? ' <span class=\"acct-blocked-hint\" title=\"' + a.note + '\">· ' + a.note + '</span>' : '' }) + '</span><span class=\"acct-key-actions\"><button class=\"acct-icon\"></button></span></div>'; }).join('');\n";
    const page = (lang, bundle = './ma.js') => '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./style.css"></head>\n'
      + '<body><script>' + "localStorage.setItem('vibespace.lang','" + (lang || 'en') + "');" + '<' + '/script><div id="mount" class="acct-list" style="width:420px"></div><div id="full" class="acct-list" style="width:420px"></div><script src="' + bundle + '"></script><script>\n'
      + "const A = (id, name, ls, type) => ({ id, name, type: type || 'subscription', loginState: ls });\n"
      + 'window.chips = { row: MA.loginExpiryChipHtml(A("sub-00000000011f", "Account X", ' + lsRow + ')), near: MA.loginExpiryChipHtml(A("sub-00000000011f", "Account X", ' + lsNear + ')), host: MA.loginExpiryChipHtml(A("sub-00000000011f", "Account X", ' + lsRow + '), { local: false }),'
      + ' pool: MA.loginExpiryChipHtml(A("pool-000000000100", "Pool one", ' + lsPool + ', "pooled")), old: MA.loginExpiryChipHtml(A("sub-00000000011f", "Account X", ' + lsOld + ')) };\n'
      + "document.getElementById('mount').innerHTML = '" + rowH('Account X', 'window.chips.row') + "' + '" + rowH('Pool one', 'window.chips.pool') + "' + '" + rowH('Account X (base verdict)', 'window.chips.old') + "';\n" + fullRows
      + '<' + '/script></body></html>';
      fs.writeFileSync(path.join(dir, 'en.html'), page('')); fs.writeFileSync(path.join(dir, 'zh.html'), page('zh')); fs.writeFileSync(path.join(dir, 'base-en.html'), page('', './ma-base.js'));
    await esbuild.build({ stdin: { contents: maWords, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' }, bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma-words.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    fs.writeFileSync(path.join(dir, 'words-en.html'), page('', './ma-words.js'));
    const TWICE = ['(oatEndOnChip(a, { local }) ? \'\' : ` <span', '(false ? \'\' : ` <span'];
    ck('the last-day control cut the countdown\'s step-aside out of manage-agents.js', maSrc.split(TWICE[0]).length === 2);
    await esbuild.build({ stdin: { contents: maSrc.replace(TWICE[0], TWICE[1]), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' }, bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, 'ma-twice.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    fs.writeFileSync(path.join(dir, 'twice-en.html'), page('', './ma-twice.js'));
    const CDP_PORT = await freePort();
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=900,700', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let sq = 0; const pend = new Map();
      sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++sq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const ev = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      const look = async (lang) => {
        await cdp('Page.navigate', { url: 'file://' + path.join(dir, lang + '.html') }); await sleep(1200);
        return ev(`(() => { const sp = [...document.querySelectorAll('.acct-login-chip')]; const r = document.getElementById('mount').getBoundingClientRect();
          const ref = document.createElement('span'); ref.className = 'acct-blocked-hint'; document.body.appendChild(ref);
            const full = Object.fromEntries([...document.querySelectorAll('#full .acct-key-row')].map((row) => { const c = row.querySelector('.acct-login-chip');
            return [row.dataset.k, { text: row.textContent, tail: row.querySelector('.acct-key-tail').textContent, chip: c ? c.textContent : null, chipColor: c ? getComputedStyle(c).color : null, chipTitle: c ? c.title : null,
              chipAria: c ? c.getAttribute('aria-label') : null, soft: row.querySelector('.acct-extra-soft') ? row.querySelector('.acct-extra-soft').textContent : null, chipRole: c ? c.getAttribute('role') + '/' + c.getAttribute('tabindex') : null, chipW: c ? c.getBoundingClientRect().width : null, chipSvgW: c && c.querySelector('svg') ? c.querySelector('svg').getBoundingClientRect().width : null,
              notLoggedIn: !!row.querySelector('.ob-warn'), green: [...row.querySelectorAll('.acct-linked-hint')].map((x) => x.textContent), amber: [...row.querySelectorAll('.acct-blocked-hint:not(.acct-login-chip)')].map((x) => x.textContent) }]; }));
          return { yellow: getComputedStyle(ref).color, chips: window.chips, full, rows: sp.map((s) => ({ text: s.textContent, color: getComputedStyle(s).color, title: s.title, relogin: s.dataset.relogin, aria: s.getAttribute('aria-label'), role: s.getAttribute('role') + '/' + s.getAttribute('tabindex'), w: s.getBoundingClientRect().width, svgW: s.querySelector('svg') ? s.querySelector('svg').getBoundingClientRect().width : 0 })), clip: { x: 0, y: 0, width: Math.ceil(r.right) + 8, height: Math.ceil(r.bottom) + 8 } }; })()`);
      };
      const en = await look('en');
      const [rowC, poolC, oldC] = en.rows;
      const YELLOW = en.yellow; // the class default = the theme's warning colour
      console.log('    en row: ' + rowC.text + ' | ' + rowC.color + '\n    en pool: ' + poolC.text + ' | ' + poolC.color + '\n    base verdict row: ' + oldC.text + ' | ' + oldC.color);
      const quietOk = (c, name) => !!c && c.text.trim() === '' && c.aria === name && c.svgW > 0 && c.w <= c.svgW + 7 && c.role === 'button/0';
        ck('BROWSER: the owner\'s row (a QUIET token: not in its last day, no refusal) draws the chip as its CLOCK ALONE — no words, «long-lived token only» its screen-reader name, the warning colour, the tooltip keeps the two facts, the re-login door (role button, tabindex 0), its box the icon + its padding (' + (rowC.w || 0).toFixed(1) + ' px for a ' + (rowC.svgW || 0).toFixed(1) + ' px icon)',
          gateOf(quietOk(rowC, 'long-lived token only')) && rowC.color === YELLOW && rowC.relogin === 'sub-00000000011f' && gateOf(/sessions keep running on its long-lived token \(valid until/.test(rowC.title)) && verdictOf(/only the quota refresh/.test(rowC.title)));
      ck('BROWSER: RED control — the BASE verdict for the same row draws the red "login expired … — re-login" chip', gateOf(/login expired .* — re-login/.test(oldC.text)) && oldC.color !== YELLOW && verdictOf(/every session on this account fails/.test(oldC.title)));
      ck('BROWSER: the token\'s last day counts the TOKEN down; a host section hides an oat-only row', gateOf(/>long-lived token only · ends in 20 h</.test(en.chips.near)) && en.chips.host === '');
      ck('BROWSER: the pool row keeps the slot truth (red) and says the pool cannot use the member\'s token', gateOf(/Account X: login signed out — re-login · the pool can’t use its long-lived token/.test(poolC.text)) && poolC.color !== YELLOW && verdictOf(/a pooled session reads the login file/.test(poolC.title)));
      const zh = await look('zh');
      console.log('    zh row: ' + zh.rows[0].text + '\n    zh pool: ' + zh.rows[1].text);
        ck('BROWSER zh: the quiet chip is the clock alone, «仅长期 token» its screen-reader name (warning colour) + the pool line keeps its words', gateOf(quietOk(zh.rows[0], '仅长期 token')) && zh.rows[0].color === YELLOW && verdictOf(zh.rows[1].text.includes('池用不了它的长期 token')));
      // THE WHOLE ROWS: the word once; row A's line 2 is the e-mail or empty (never "not logged in"); row B keeps e-mail · plan
      const once = (r, w) => (r.text.split(w).length - 1) === 1;
      const { A, B, Ae, amber, hostA, bare } = en.full;
      console.log('    en row A: [' + A.tail + '] ' + A.text.trim() + '\n    en row B: [' + B.tail + '] ' + B.text.trim());
      // lane oat-chip-icon: a QUIET row says the token by its clock alone — the words are its name, never on the line
      const quietRow = (r, name) => r.chip.trim() === '' && r.chipAria === name && r.chipSvgW > 0 && r.chipW <= r.chipSvgW + 7 && r.chipRole === 'button/0' && !r.text.includes(name);
      ck('BROWSER row A (login gone, token valid, no e-mail): line 2 EMPTY, the chip its clock alone («long-lived token only» its name, not on the line), no green token tag, never "not logged in"',
        A.tail === '' && gateOf(quietRow(A, 'long-lived token only')) && A.chipColor === YELLOW && A.green.length === 0 && A.amber.length === 0 && !A.notLoggedIn && !/not logged in/.test(A.text));
      ck('BROWSER row A with a known e-mail: line 2 = the e-mail alone', Ae.tail === 'you@example.com' && gateOf(quietRow(Ae, 'long-lived token only')) && Ae.green.length === 0);
      ck('BROWSER row B (expired login still parses loggedIn + valid token): line 2 = e-mail · plan, the chip its clock alone, no green token tag',
        B.tail === 'you@example.com · max' && gateOf(quietRow(B, 'long-lived token only')) && B.chipColor === YELLOW && B.green.length === 0 && !/· long-lived token(?! only)/.test(B.text));
      ck('BROWSER: a token in its last 30 days keeps the amber countdown tag beside the quiet chip (another fact, its words)', gateOf(quietRow(amber, 'long-lived token only')) && amber.amber.map((x) => x.trim()).join('|') === '· long-lived token · 12d left' && amber.green.length === 0);
      ck('BROWSER: a host section is unchanged (no chip there; the ident says the word, no healthy tag)', hostA.chip === null && hostA.green.join('|') === 'long-lived token only' && verdictOf(once(hostA, 'long-lived token only')));
      ck('BROWSER: a token row with no chip (no login file at all) says the word in its ident, as before', bare.chip === null && bare.green[0] === 'long-lived token only' && !bare.notLoggedIn);
      const zA = zh.full.A, zB = zh.full.B;
      console.log('    zh row A: [' + zA.tail + '] ' + zA.text.trim() + '\n    zh row B: [' + zB.tail + '] ' + zB.text.trim());
      ck('BROWSER zh rows A / B: the chip its clock alone («仅长期 token» its name), no 「· 长期 token」, no 未登录', zA.tail === '' && gateOf(quietRow(zA, '仅长期 token')) && zA.green.length === 0 && !zA.notLoggedIn
        && zB.tail === 'you@example.com · max' && gateOf(quietRow(zB, '仅长期 token')) && zB.green.length === 0);
      // lane oat-chip-icon r2: the note after a quiet chip starts at once; the token's last day is said ONCE (the chip's
      // «ends in»; the countdown tag steps aside, its hover sentence on the chip's hover; the chip keeps its re-login door)
      const { noted, last } = en.full;
      const tokenTags = (r) => r.amber.map((x) => x.trim()).filter((x) => /long-lived token/.test(x));   // the note is a hint too
      console.log('    en noted: [' + noted.soft + ']\n    en last: chip [' + last.chip.trim() + '] token tags [' + tokenTags(last).join('|') + ']');
      ck('BROWSER r2: a quiet row\'s note starts at once — no orphan «·» after the clock («' + (noted.soft || '').trim() + '»)', gateOf(quietRow(noted, 'long-lived token only')) && (noted.soft || '').trim() === '3548 09');
      ck('BROWSER r2: the token\'s LAST DAY is said once — the chip «long-lived token only · ends in 20 h» (its re-login door), no countdown tag beside it, the countdown\'s sentence at the end of the chip\'s hover, the note behind it',
        last.chip.trim() === 'long-lived token only · ends in 20 h' && tokenTags(last).length === 0 && last.chipRole === 'button/0' && gateOf(/expires in 0\.8 days — re-mint it in «Long-lived token \(active\)…»\.$/.test(last.chipTitle)) && (last.soft || '').trim() === '· 3548 09');
      const twice = await look('twice-en');
      ck('BROWSER r2: RED control — with the step-aside cut, the last day is said twice (the countdown tag beside the chip)', tokenTags(twice.full.last).join('|') === '· long-lived token · 0.8d left');
      // RED control (lane oat-chip-icon): the quiet return cut — the same rows draw today's words on the line
      const words = await look('words-en');
      ck('BROWSER: RED control — with the quiet return cut, the owner\'s row and row A draw the words «long-lived token only» on the line (the icon checks fail)',
        !quietOk(words.rows[0], 'long-lived token only') && words.rows[0].text.trim() === 'long-lived token only' && !quietRow(words.full.A, 'long-lived token only') && verdictOf(once(words.full.A, 'long-lived token only')));
      const base = await look('base-en');
      const bA = base.full.A, bB = base.full.B;
      console.log('    base row A: [' + bA.tail + '] ' + bA.text.trim() + '\n    base row B: [' + bB.tail + '] ' + bB.text.trim());
      ck('BROWSER: RED control — the base words draw THREE hints on row A (ident word + the chip sentence + the green tag) and none of the word on row B',
        bA.green.map((x) => x.trim()).join('|') === 'long-lived token only|· long-lived token' && gateOf(/login expired · sessions use the long-lived token/.test(bA.chip))
        && !/long-lived token only/.test(bB.text) && bB.green.map((x) => x.trim()).join('|') === '· long-lived token' && verdictOf(/login expired · sessions use the long-lived token/.test(bB.chip)));
        // LOGIN_OAT_SHOTS=<dir> writes row-oat-only-<lang>.png (the owner's row) and pool-row-<lang>.png,
      // + row-a-<lang>.png / row-b-<lang>.png (the two whole rows; lang base-en = the RED control's words)
      if (process.env.LOGIN_OAT_SHOTS) {
        for (const lang of ['en', 'zh', 'base-en']) {
          await look(lang);
          const rects = await ev(`[...document.querySelectorAll('#mount .acct-key-row')].slice(0, 2).concat(['A', 'B'].map((k) => document.querySelector('#full .acct-key-row[data-k="' + k + '"]'))).map((r) => { const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, width: Math.ceil(b.width), height: Math.ceil(b.height) + 2 }; })`);
          for (const [i, name] of [[0, 'row-oat-only'], [1, 'pool-row'], [2, 'row-a'], [3, 'row-b']]) {
            if (lang === 'base-en' && i < 2) continue;
            const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...rects[i], scale: 2 } });
            fs.writeFileSync(path.join(process.env.LOGIN_OAT_SHOTS, name + '-' + lang + '.png'), Buffer.from(shot.data, 'base64'));
          }
        }
      }
      sock.close();
    } catch (e) { ck('BROWSER §10 ran: ' + e.message, false); }
    finally { try { chrome.kill('SIGKILL'); } catch { } }
  }
}
// §11 THE TOKEN IN THE FOLDER IS A NOUN (lane oat-chip-words, 2026-10-15, owner: "哪有人在这种提示的地方写这么长的废话的，
// 就写长期token不就行了？"). A member whose long-lived token was written into its credential folder drew the chip
// 「长期 token 已写入此账号目录（CLI 2.1.296 已验）」 — three lines in a 260 px sidebar. The chip is now the noun
// 「长期 token」 / "Long-lived token" / 「長期トークン」 (a HELD file's too); the sentence leads its hover. Real
// manage-agents.js + style.css in headless Chrome: the desk sidebar (260 px − padding, and its 200 px minimum) and a
// 360 px phone (the sidebar is the whole screen there). RED control = this file with the base sentence back on the chip.
console.log('— §11 the token-in-folder chip is one noun (desk + phone)');
{
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  if (!CHROME) console.log('  SKIP: no chrome binary on this machine (the chip legs need headless chrome)');
  else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-loat11-'));
    const stubBV = { name: 'stub-bv', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    const bundle = (opts, out) => esbuild.build({ ...opts, bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, out), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    await bundle({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')] }, 'ma.js');
    const maSrc = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
    const CUT = [": t('Long-lived token');\n",
      ": held ? t('this CLI version is not measured: running sessions continue, no new ones are placed here')\n        : t('long-lived token written to this account’s folder (CLI {cli} verified)', { cli });\n"];
    // lane oat-chip-icon: a token in the folder, verified, not in its last day, not held is QUIET — the chip's clock alone, the
    // noun its screen-reader name; a HELD file keeps the noun. CUT_QUIET = that return, cut (the base and the WORDS controls)
    const CUT_QUIET = maSrc.split('\n').find((l) => l.startsWith('      if (quiet) return ') && l.includes('acct-login-quiet')) || '@none@';
    const maBase = maSrc.replace(CUT[0], CUT[1]).replace(CUT_QUIET + '\n', '');
    ck('the noun control cut the chip word out of manage-agents.js (the base sentence back on the chip)', maSrc.split(CUT[0]).length === 2 && !maBase.includes(CUT[0]));
    ck('the icon control cut the in-folder quiet return out of manage-agents.js (the noun back on the chip)', CUT_QUIET !== '@none@' && maSrc.split(CUT_QUIET).length === 2);
    await bundle({ stdin: { contents: maBase, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' } }, 'ma-base.js');
    await bundle({ stdin: { contents: maSrc.replace(CUT_QUIET + '\n', ''), resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' } }, 'ma-words.js');
    fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'style.css'));
    const D = 86400e3, NOWB = Date.now();
    const ls = { state: 'oat-only', login: 'logged-out', msLeft: 300 * D, refreshExpiresAt: NOWB - 9 * H, oatValidUntil: NOWB + 300 * D, oatFile: true };
    const ROWS = JSON.stringify([
      ['W', { id: 'sub-000000000137', name: 'Account M', type: 'subscription', oat: true, oatDaysLeft: 300, loggedIn: false, oatFile: { state: 'written', cli: '2.1.296' }, loginState: ls }, 'account-m@example.com'],
      ['Hd', { id: 'sub-000000000115', name: 'Account K', type: 'subscription', oat: true, oatDaysLeft: 300, loggedIn: false, oatFile: { state: 'held', reason: 'cli-unmeasured', cli: '2.1.301' }, loginState: ls }, 'account-k@example.com'],
      // row B-f892: the newest sign-in in the row's folder is not known to be its own, or is another account's: the pool's own words are the row's line
      ...['unproven', 'elsewhere'].map((leaving, i) => [leaving, { id: 'sub-00000000014' + i, name: 'Account ' + 'NP'[i], type: 'subscription', loggedIn: true, loginState: { state: 'ok', msLeft: 20 * D, refreshExpiresAt: NOWB + 20 * D }, leaving }, `account-${'np'[i]}@example.com`])]);
    // composed like the roster row (keyLines): ident from subIdentHtml, the extras from acctExtrasHtml (same as §10)
    const rowsJs = "const ROWS = " + ROWS + ";\nfor (const id of ['desk', 'min', 'phone']) document.getElementById(id).innerHTML = ROWS.map(([k, a, email]) => { const chip = MA.loginExpiryChipHtml(a), oat = MA.oatTagHtml(a);\n"
      + "  return '<div class=\"acct-key-row\" data-k=\"' + k + '\"><span class=\"acct-type-icon\"></span><span class=\"acct-key-main\"><span class=\"acct-key-line\"><span class=\"acct-key-name\">' + a.name + '</span><span class=\"acct-key-tail\">' + MA.subIdentHtml(a, { email })"
      + " + '</span></span>' + MA.acctExtrasHtml({ login: chip, oat, oatWarn: false }) + '</span><span class=\"acct-key-actions\"><button class=\"acct-icon\"></button></span></div>'; }).join('');\n";
    const page = (lang, js) => '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./style.css"></head>\n'
      + "<body style=\"margin:12px\"><script>localStorage.setItem('vibespace.lang','" + lang + "');<" + "/script>"
      + '<div id="desk" class="acct-list" style="width:236px"></div><div id="min" class="acct-list" style="width:176px"></div><div id="phone" class="acct-list" style="width:calc(100vw - 24px)"></div>'
      + '<script src="./' + js + '"></script><script>\n' + rowsJs + '<' + '/script></body></html>';
    for (const lang of ['en', 'zh', 'ja']) fs.writeFileSync(path.join(dir, lang + '.html'), page(lang, 'ma.js'));
    fs.writeFileSync(path.join(dir, 'base-en.html'), page('en', 'ma-base.js'));
    fs.writeFileSync(path.join(dir, 'words-en.html'), page('en', 'ma-words.js'));
    const CDP_PORT = await freePort();
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=900,700', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let sq = 0; const pend = new Map();
      sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++sq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const ev = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      // per list: each row's chip words, hover, LINES (distinct tops of its TEXT nodes — the svg's own rect is not a line),
      // and whether it overflows its box or the row
      const look = async (lang, phone) => {
        if (phone) await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 740, deviceScaleFactor: 2, mobile: true });
        else await cdp('Emulation.clearDeviceMetricsOverride');
        await cdp('Page.navigate', { url: 'file://' + path.join(dir, lang + '.html') }); await sleep(900);
        return ev(`(() => { const lines = (el) => { const tops = new Set(), w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n;
            while ((n = w.nextNode())) { if (!n.textContent.trim()) continue; const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) if (b.width > 0) tops.add(Math.round(b.top)); } return tops.size; };
          const out = {}; for (const id of ${phone ? "['phone']" : "['desk', 'min']"}) { const list = document.getElementById(id);
            out[id] = { width: Math.round(list.getBoundingClientRect().width), rows: Object.fromEntries([...list.querySelectorAll('.acct-key-row')].map((row) => { const c = row.querySelector('.acct-login-chip'), cr = c.getBoundingClientRect(), rr = row.getBoundingClientRect();
              const sv = c.querySelector('svg');
              return [row.dataset.k, { chip: c.textContent.trim(), title: c.title, lines: lines(c), fits: c.scrollWidth <= c.clientWidth + 1 && cr.right <= rr.right + 0.5, relogin: c.dataset.relogin,
                aria: c.getAttribute('aria-label'), role: c.getAttribute('role') + '/' + c.getAttribute('tabindex'), w: cr.width, svgW: sv ? sv.getBoundingClientRect().width : 0 }]; })) }; }
          return out; })()`);
      };
      const NOUN = { en: 'Long-lived token', zh: '长期 token', ja: '長期トークン' };
      const LEAD = { en: ['Written to this account’s folder; CLI 2.1.296 verified.', 'Written to this account’s folder, but Claude Code 2.1.301 is not in this VibeSpace’s records yet'], zh: ['已写入此账号目录；CLI 2.1.296 已验。', '已写入这个账号的文件夹，但 Claude Code 2.1.301 还不在这个 VibeSpace 的记录里'], ja: ['このアカウントのフォルダーに書き込み済み；CLI 2.1.296 で検証済み。', 'このアカウントのフォルダに書き込み済みですが、Claude Code 2.1.301 はまだこの VibeSpace の記録にありません'] }; // lane cli-self-measure: never «unmeasured»
      // a QUIET token (W: in the folder, verified) is the clock alone — the noun its screen-reader name, its box the icon + its
      // padding, so the note behind it has the line; a HELD file (Hd) keeps the noun on one line
      const REFUSED = { unproven: { en: 'newest sign-in could not be matched to the account — sign in again', zh: '最近一次登录无法对应到这个账号——请重新登录', ja: '直近のログインがこのアカウントのものか確認できません——もう一度ログインしてください' },
        elsewhere: { en: 'signed in to another account a moment ago — if this stays, sign in again', zh: '刚刚登录成了另一个账号——如果一直这样，请重新登录', ja: '少し前に別のアカウントでログインされました——このままの場合は、もう一度ログインしてください' } };
      const refusedOk = (lang, rows) => ['unproven', 'elsewhere'].every((how, i) => { const c = rows[how]; return !!c && c.chip === REFUSED[how][lang] && c.fits && c.relogin === 'sub-00000000014' + i && c.role === 'button/0' && c.svgW === 10; });
      const quietOk = (lang, c) => c.chip === '' && c.aria === NOUN[lang] && c.svgW > 0 && c.w <= c.svgW + 7 && c.role === 'button/0' && c.fits;
      const nounOk = (lang, r) => quietOk(lang, r.W) && r.Hd.chip === NOUN[lang] && r.Hd.lines === 1 && r.Hd.fits;
      for (const lang of ['en', 'zh', 'ja']) {
        const desk = await look(lang, false), phone = await look(lang, true);
        for (const [where, l] of [['desk sidebar', desk.desk], ['200 px sidebar', desk.min], ['phone', phone.phone]]) {
          console.log('    ' + lang + ' ' + where + ' (' + l.width + ' px): [' + l.rows.W.chip + '] ' + l.rows.W.lines + ' line · [' + l.rows.Hd.chip + '] ' + l.rows.Hd.lines + ' line');
          ck('BROWSER ' + lang + ' ' + where + ' (' + l.width + ' px): a quiet token\'s chip is its clock alone («' + NOUN[lang] + '» its name, ' + l.rows.W.w.toFixed(1) + ' px for a ' + l.rows.W.svgW.toFixed(1) + ' px icon); a HELD file\'s says only 「' + NOUN[lang] + '」, ONE line, inside its row', verdictOf(nounOk(lang, l.rows)));
          ck('BROWSER ' + lang + ' ' + where + ' (' + l.width + ' px): a row whose newest sign-in is refused says why, whole and inside its row (' + l.rows.unproven.lines + ' and ' + l.rows.elsewhere.lines + ' lines), and the line is the press that signs in again (B-f892)', verdictOf(refusedOk(lang, l.rows)));
        }
        const W = desk.desk.rows.W, Hd = desk.desk.rows.Hd;
        ck('BROWSER ' + lang + ': the hover leads with the facts the chip used to say (「' + LEAD[lang][0] + '」) and keeps the rest; the re-login door stays',
          gateOf(W.title.startsWith(LEAD[lang][0])) && W.title.length > LEAD[lang][0].length + 20 && W.relogin === 'sub-000000000137');
        ck('BROWSER ' + lang + ': a HELD file\'s hover names the hub\'s CLI as not in the records yet (lane cli-self-measure: never «unmeasured», never "verified")', gateOf(Hd.title.startsWith(LEAD[lang][1])) && !Hd.title.includes('2.1.296') && Hd.relogin === 'sub-000000000115');
      }
      const base = await look('base-en', false);
      console.log('    base desk: [' + base.desk.rows.W.chip + '] ' + base.desk.rows.W.lines + ' lines');
      ck('BROWSER: RED control — the base sentence on the chip fails the same check at the desk sidebar (' + base.desk.rows.W.lines + ' lines)',
        !nounOk('en', base.desk.rows) && base.desk.rows.W.chip === 'long-lived token written to this account’s folder (CLI 2.1.296 verified)' && base.desk.rows.W.lines > 1);
      const words = await look('words-en', false);
      ck('BROWSER: RED control — with the quiet return cut, the in-folder chip says «Long-lived token» on the line again (the icon check fails)', !quietOk('en', words.desk.rows.W) && words.desk.rows.W.chip === 'Long-lived token');
      // LOGIN_OAT_SHOTS=<dir>, or the kit's --shots (VS_UI_SHOTS_DIR), writes oat-folder-<lang>-desk.png / oat-folder-<lang>-phone.png (lang base-en = the control's words)
      const shotsDir = process.env.LOGIN_OAT_SHOTS || process.env.VS_UI_SHOTS_DIR;
      if (shotsDir) {
        for (const [lang, phone] of [['en', false], ['zh', false], ['ja', false], ['base-en', false], ['en', true], ['zh', true], ['ja', true]]) {
          await look(lang, phone);
          const r = await ev(`(() => { const b = document.getElementById('${phone ? 'phone' : 'desk'}').getBoundingClientRect(); return { x: Math.floor(b.x) - 4, y: Math.floor(b.y) - 4, width: Math.ceil(b.width) + 8, height: Math.ceil(b.height) + 8 }; })()`);
          const shot = await cdp('Page.captureScreenshot', { format: 'png', clip: { ...r, scale: phone ? 1 : 2 } });
          fs.writeFileSync(path.join(shotsDir, 'oat-folder-' + lang + '-' + (phone ? 'phone' : 'desk') + '.png'), Buffer.from(shot.data, 'base64'));
        }
      }
      sock.close();
    } catch (e) { ck('BROWSER §11 ran: ' + e.message, false); }
    finally { try { chrome.kill('SIGKILL'); } catch { } }
  }
}
console.log('— §12 the row says why its reading ages: never probed / the last probe failed (lane auto-cli-oat-unprobeable)');
{
  // The owner (2026-10-22): «为什么现在开始出现很多长时间没刷新过用量信息的账户 因为一直没用到过吗？» — six oat-only rows read
  // 35–48 h old and the row said only the age. Now: an account the probe cannot prove says so on its age chip's tooltip and
  // on its 「仅长期 token」 chip's (the chip's ONE word stays — the owner's 2026-10-14 ruling); a probeable account whose last
  // probe failed says why on the age chip's tooltip, until a reading newer than that failure lands. The age stays (a fact).
  // Rows composed from the REAL helpers (loginExpiryChipHtml, acctProbeNote, _acctUsageHtml, _repaintRosterUsage) + the
  // real style.css; RED CONTROL = manage-agents.js with the note helper cut back to nothing (the base's row).
  const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
  const maSrc = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8');
  const keyAt = maSrc.indexOf('const keyLines = rosterAccts.map(a => {'), keyEnd = maSrc.indexOf('}).join(', keyAt);
  const keySrc = keyAt > 0 && keyEnd > keyAt ? maSrc.slice(keyAt, keyEnd) : '';
  ck('§12 WIRING: the claude row stamps the note on its usage cell and renders the cell with it; the poll\'s repaint hands the stamp back',
    gateOf(keySrc.includes("const probeNote = !selectedHost && usageStamp && usageStamp.src === 'accounts' && usageStamp.key === a.id ? acctProbeNote(a) : null;")) && gateOf(keySrc.includes('${probeNoteAttrs(probeNote)}')) && gateOf(keySrc.includes('usageHtml(rowSnap.u, rowSnap.est, probeNote)'))
    && gateOf(maSrc.includes('const html = this._acctUsageHtml(snap.u, snap.est, probeNoteOfCell(cell.dataset), snap.backend);')) && verdictOf(maSrc.includes('const usageHtml = (u, est, probeNote = null) => this._acctUsageHtml(u, est, probeNote);')));
  if (!CHROME) console.log('  SKIP: no chrome binary on this machine (the §12 legs need headless chrome)');
  else {
    const { spawn } = await import('node:child_process');
    const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-loat12-'));
    const stubBV = { name: 'stub-bv', setup(b) { b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); } };
    const bundle = (opts, out) => esbuild.build({ ...opts, bundle: true, format: 'iife', globalName: 'MA', platform: 'browser', target: 'es2022', outfile: path.join(dir, out), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [stubBV] });
    await bundle({ entryPoints: [path.join(REPO, 'src/lib/manage-agents.js')] }, 'ma.js');
    const CUT = ["export function acctProbeNote(a) {\n  if (!a || typeof a !== 'object') return null;", 'export function acctProbeNote(a) {\n  return null;'];
    const maBase = maSrc.replace(CUT[0], CUT[1]);
    ck('§12 the control cut the note helper back to nothing (the base row: the age alone)', maSrc.split(CUT[0]).length === 2 && !maBase.includes(CUT[0]));
    await bundle({ stdin: { contents: maBase, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'manage-agents.js', loader: 'js' } }, 'ma-base.js');
    fs.copyFileSync(path.join(REPO, 'public/style.css'), path.join(dir, 'style.css'));
    function pageMain() { // runs IN the page
      const H = 3600e3, D = 86400e3, NOW = Date.now();
      class Host {} MA.installManageAgents(Host); const app = new Host();
      const u = (ageMs) => ({ fetchedAt: NOW - ageMs, fiveHour: { utilization: 0.2, resetsAt: Math.round((NOW + 2 * H) / 1000) }, sevenDay: { utilization: 0.4, resetsAt: Math.round((NOW + 50 * H) / 1000) } });
      const LS_OAT = { state: 'oat-only', login: 'expired', msLeft: 300 * D, refreshExpiresAt: NOW - 3 * D, oatValidUntil: NOW + 300 * D };
      const LS_OK = { state: 'ok', msLeft: 20 * D, refreshExpiresAt: NOW + 20 * D };
      const ROWS = [
        ['O', { id: 'sub-00000000011f', name: 'Account I', type: 'subscription', oat: true, oatDaysLeft: 300, loggedIn: true, loginState: LS_OAT, oatCli: { cli: '2.1.308', measured: false }, probeEligibility: 'unprobeable:cli-unmeasured' }, u(35 * H)],
        ['N', { id: 'sub-00000000011b', name: 'Account J', type: 'subscription', oat: true, oatDaysLeft: 300, loggedIn: true, loginState: LS_OAT, probeEligibility: 'unprobeable:oat-no-profile' }, u(40 * H)],
        ['Q', { id: 'sub-000000000129', name: 'Account V', type: 'subscription', oat: true, oatDaysLeft: 300, loggedIn: true, loginState: { ...LS_OAT, login: 'none', oatFile: true }, oatFile: { state: 'written', cli: '2.1.306' }, oatCli: { cli: '2.1.306', measured: true }, probeEligibility: 'probeable' }, u(20 * 60e3)],
        ['F', { id: 'sub-000000000111', name: 'Account K', type: 'subscription', loggedIn: true, loginState: LS_OK, probeEligibility: 'probeable', probe: { at: NOW - H, ok: false, why: 'exit 1: Not logged in · Please run /login' } }, u(3 * H)],
        ['X', { id: 'sub-000000000139', name: 'Account D', type: 'subscription', loggedIn: true, loginState: LS_OK, probeEligibility: 'probeable', probe: { at: NOW - H, ok: false, why: 'exit 1: <img src=x onerror="window.__xss=1">' } }, u(3 * H)],
        ['S', { id: 'sub-00000000012a', name: 'Account L', type: 'subscription', loggedIn: true, loginState: LS_OK, probeEligibility: 'probeable', probe: { at: NOW - 5 * H, ok: false, why: 'exit 1: older than the reading' } }, u(1 * H)],
        ['K', { id: 'sub-000000000117', name: 'Account Y', type: 'subscription', loggedIn: true, loginState: LS_OK, probeEligibility: 'probeable' }, u(2 * H)],
      ];
      document.getElementById('rows').innerHTML = ROWS.map(([k, a, uu]) => '<div class="acct-key-row" data-k="' + k + '"><span class="acct-type-icon"></span><span class="acct-key-main"><span class="acct-key-line"><span class="acct-key-name">' + a.name + '</span>'
        + '<span class="acct-key-tail">' + MA.subIdentHtml(a, { email: '' }) + '</span></span>' + MA.acctExtrasHtml({ login: MA.loginExpiryChipHtml(a), oat: MA.oatTagHtml(a), oatWarn: false }) + '</span>'
        + '<span class="acct-usage-cell">' + app._acctUsageHtml(uu, null, MA.acctProbeNote ? MA.acctProbeNote(a) : null) + '</span><span class="acct-key-actions"><button class="acct-icon"></button></span></div>').join('');
      // THE POLL'S REPAINT: a stamped cell (as the row template stamps it — probeNoteAttrs) repainted from the maps
      const n = MA.acctProbeNote ? MA.acctProbeNote(ROWS[0][1]) : null;
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
      document.getElementById('poll').innerHTML = '<div class="acct-key-row" data-k="P"><span class="acct-usage-cell" data-usage-src="accounts" data-usage-key="sub-00000000011f"' + (n ? ' data-probe-note="' + esc(n.text) + '" data-probe-at="0"' : '') + '></span></div>';
      app._accountUsage = { 'sub-00000000011f': ROWS[0][2] }; app._usageEstimates = {};
      window.repainted = app._repaintRosterUsage();
    }
    const page = (lang, js) => '<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><link rel="stylesheet" href="./style.css"></head>\n'
      + "<body style=\"margin:12px\"><script>localStorage.setItem('vibespace.lang','" + lang + "');<" + "/script>"
      + '<div id="rows" class="acct-list" style="width:520px"></div><div id="poll" class="acct-list" style="width:520px"></div>'
      + '<script src="./' + js + '"></script><script>\n(' + pageMain.toString() + ')();\n<' + '/script></body></html>';
    for (const lang of ['en', 'zh', 'ja']) fs.writeFileSync(path.join(dir, lang + '.html'), page(lang, 'ma.js'));
    fs.writeFileSync(path.join(dir, 'base-en.html'), page('en', 'ma-base.js'));
    const CDP_PORT = await freePort();
    const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + CDP_PORT, '--no-first-run', '--disable-gpu', '--window-size=900,700', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    try {
      const WS = require(path.join(REPO, 'node_modules/ws'));
      const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out')), ms); if (t.unref) t.unref(); })]);
      let target = null;
      target = await waitPageTarget(CDP_PORT, { polls: 60, everyMs: 200 }); // B-fcae: the one waiter (a miss always waits)
      if (!target) throw new Error('chrome never came up');
      const sock = new WS(target.webSocketDebuggerUrl);
      await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
      let sq = 0; const pend = new Map();
      sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
      const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++sq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
      const ev = async (e) => { const rr = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (rr.exceptionDetails) throw new Error(rr.exceptionDetails.exception?.description || 'threw'); return rr.result.value; };
      await cdp('Page.enable'); await cdp('Runtime.enable');
      await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
      const look = async (lang) => {
        await cdp('Page.navigate', { url: 'file://' + path.join(dir, lang + '.html') }); await sleep(900);
        return ev(`(() => { const out = {}; for (const row of document.querySelectorAll('.acct-key-row')) { const age = row.querySelector('.acct-usage-age'), chip = row.querySelector('.acct-login-chip');
            out[row.dataset.k] = { age: age ? age.textContent.trim() : null, ageTitle: age ? age.title : null, chip: chip ? chip.textContent.trim() : null, chipAria: chip ? chip.getAttribute('aria-label') : null, chipTitle: chip ? chip.title : null, relogin: chip ? chip.dataset.relogin : null, imgs: row.querySelectorAll('img').length, text: row.textContent }; }
          return { rows: out, xss: window.__xss === 1, repainted: window.repainted }; })()`);
      };
      const W = {
        // `age`: the row's 2100 minutes as a MARK — the same letters in every language (hotfix 2.369.401, the owner's «不如还是继续用
        // h/d»: .399's «35小时» / «35時間» went back to «35h»); its tooltip `ago` is a SENTENCE and keeps the interface's words
        en: { age: '35h', never: 'Long-lived token only, and Claude Code 2.1.308 isn’t cleared for it on this machine yet: can’t be probed — refreshes when a session uses it', noProfile: 'Long-lived token only, without the profile scope: can’t be probed — refreshes when a session uses it', failed: 'Last probe failed: ', chip: 'long-lived token only', ago: 'Last refreshed 2100 min ago' },
        zh: { age: '35h', never: '只有长期 token，而 Claude Code 2.1.308 还没有在本机为它确认通过：无法探测——会话使用它时会刷新', noProfile: '仅长期 token（无 profile 权限）：无法主动探测，用到时才刷新', failed: '上次探测失败：', chip: '仅长期 token', ago: '2100 分钟前刷新' },
        ja: { age: '35h', never: '長期トークンのみで、Claude Code 2.1.308 はまだこのマシンでその確認が通っていません：調べられません——セッションが使うときに更新されます', noProfile: '長期トークンのみ（profile 権限なし）：自動では確認できません。セッションで使われたときに更新されます', failed: '前回の確認に失敗しました：', chip: '長期トークンのみ', ago: '2100 分前に更新' },
      };
      const base = await look('base-en');
      for (const lang of ['en', 'zh', 'ja']) {
        const { rows: R, xss, repainted } = await look(lang), w = W[lang];
        console.log('    ' + lang + ' O age [' + R.O.age + '] «' + R.O.ageTitle + '» · chip «' + R.O.chipTitle.slice(0, 80) + '…»\n    ' + lang + ' F age «' + R.F.ageTitle + '»');
        ck('§12 BROWSER ' + lang + ': an oat-only row keeps its age («' + R.O.age + '» — the base\'s «' + base.rows.O.age + '»: a mark, the same letters in every language) and its age chip\'s tooltip says it is not probed and why (Claude Code 2.1.308 not cleared on this machine yet), refreshed by use',
          base.rows.O.age === W.en.age && R.O.age === w.age && gateOf(R.O.ageTitle.startsWith(w.ago)) && verdictOf(R.O.ageTitle.endsWith(w.never)));
        ck('§12 BROWSER ' + lang + ': …its quiet chip (lane oat-chip-icon: the clock alone, 「仅长期 token」 its screen-reader name) — its tooltip ENDS with the same sentence (after the facts that lead it), the 登录 door stays (no new control)',
          R.O.chip === '' && R.O.chipAria === w.chip && gateOf(R.O.chipTitle.endsWith(' · ' + w.never)) && R.O.chipTitle.length > w.never.length + 30 && R.O.relogin === 'sub-00000000011f' && !R.O.text.includes(w.never));
        ck('§12 BROWSER ' + lang + ': a probeable row whose last probe failed says why on its age chip («' + w.failed + '<why>»)', gateOf(R.F.ageTitle.endsWith(w.failed + 'exit 1: Not logged in · Please run /login')) && !R.F.chip);
        ck('§12 BROWSER ' + lang + ': a markup-shaped why is TEXT in the tooltip (escHtml) — no element, no script ran', gateOf(R.X.ageTitle.endsWith(w.failed + 'exit 1: <img src=x onerror="window.__xss=1">')) && R.X.imgs === 0 && !xss);
        ck('§12 BROWSER ' + lang + ': a failure OLDER than the reading is not said; a row with no failure says nothing new', !R.S.ageTitle.includes(w.failed) && !R.K.ageTitle.includes(w.failed) && !R.K.ageTitle.includes(w.never));
        ck('§12 BROWSER ' + lang + ': the poll\'s repaint (_repaintRosterUsage) keeps the stamped note on the age chip', repainted === 1 && gateOf(R.P) && verdictOf(R.P.ageTitle.endsWith(w.never)));
        ck('§12 BROWSER ' + lang + ': a profile-less token says THAT on both tooltips (the fact that failed, named)', gateOf(R.N.ageTitle.endsWith(w.noProfile)) && gateOf(R.N.chipTitle.endsWith(' · ' + w.noProfile)) && R.N.chip === '' && R.N.chipAria === w.chip);
        ck('§12 BROWSER ' + lang + ': THE ADDENDUM — an oat-only row the probe CAN prove (profile, measured CLI, written in its folder) says nothing new: no note on its age chip, its chip\'s hover as before',
          !R.Q.ageTitle.includes(w.noProfile) && !R.Q.ageTitle.includes(w.never) && !/can’t be probed|无法主动探测|自動では確認できません/.test(R.Q.ageTitle + ' ' + (R.Q.chipTitle || '')) && R.Q.ageTitle !== '');
      }
      console.log('    base O age «' + base.rows.O.ageTitle + '» · F «' + base.rows.F.ageTitle + '»');
      ck('§12 BROWSER: RED control — the base row says only the age: no «never probed» on the age chip or the chip, no «last probe failed»',
        gateOf(base.rows.O.ageTitle.startsWith(W.en.ago)) && !base.rows.O.ageTitle.includes(W.en.never) && !base.rows.O.chipTitle.includes(W.en.never) && !base.rows.F.ageTitle.includes(W.en.failed) && gateOf(base.rows.P.ageTitle.startsWith(W.en.ago)) && !base.rows.P.ageTitle.includes(W.en.never));
      sock.close();
    } catch (e) { ck('BROWSER §12 ran: ' + e.message, false); }
    finally { try { chrome.kill('SIGKILL'); } catch { } }
  }
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
