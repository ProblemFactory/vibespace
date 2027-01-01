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

// ── THE ROWS AS THE PAGE DRAWS THEM (row B-6631) ─────────────────────────
// §7 to §12 draw their accounts by the REAL roster of Manage agents (src/lib/manage-agents.js _renderClaudeAccounts over src/lib/program-cards.js, the ONE template of a row), under the REAL
// stylesheet, in headless Chrome: a row's words are SIGNS (an icon, its words in the tooltip and a press away) and the lines at the head of its «…». Each control is a copy of a module with
// ONE line changed (served from the same stage), or a rule of the sheet taken out.
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
const MA_SRC = fs.readFileSync(path.join(REPO, 'src/lib/manage-agents.js'), 'utf8'), CSS_SRC = fs.readFileSync(path.join(REPO, 'public/style.css'), 'utf8');
const STAGE_PAGE = `import * as MA from './manage-agents.js'; import * as Cards from './program-cards.js'; import { pageCtx } from '../../scripts/lib/page-dom.mjs';
window.MA = MA; class App { } MA.installManageAgents(App, {});
const app = window.app = Object.assign(new App(), { settings: { get: () => null }, sidebar: { _webuiSessions: [] }, _agentAccessNow: () => null, _usageEstimates: {}, _rateLimit: null, _hostOwnUsage: {}, _hostAccountUsage: {}, _codexAccountUsage: {}, _homeAccountUsage: {}, _usageGlobal: {} });
window.fetch = async (u, o) => (o && o.method === 'POST' && String(u) === '/api/usage/refresh' && window.pressed.push('asked:' + u + ':' + o.body), { ok: true, status: 200, json: async () => (String(u) === '/api/usage' ? { accounts: app._accountUsage, hosts: {}, hostAccounts: {}, globalLogin: null, rateLimit: null } : String(u) === '/api/accounts' ? app._accounts : {}) });
window.pressed = []; app._reloginSubscription = (id) => { window.pressed.push('relogin:' + id); }; app._oatDialog = (id) => { window.pressed.push('token:' + id); };
/** the accounts drawn, \`width\` wide. \`on\`: another machine that is chosen → { facts of its accounts } */
window.draw = async ({ accts, usage = {}, width = 520, own = null, on = null }) => {
  document.querySelectorAll('.prog-card, .context-menu').forEach((x) => x.remove()); const card = document.createElement('section'); card.className = 'prog-card'; card.dataset.program = 'claude'; card.style.width = width + 'px'; card.innerHTML = '<div class="prog-head"><div class="prog-id"><b>Claude Code</b><span class="prog-can"></span></div></div>'; document.body.append(card);
  app._accounts = { answered: true, accounts: accts.map((a) => ({ type: 'subscription', backend: 'claude', ...a })), subscription: own || { loggedIn: false }, cliKey: {}, facts: { state: 'read' } }; app._accountUsage = usage; app.refreshAccounts = async () => app._accounts;
  const st = { claude: { installed: true, loggedIn: !!own } }, there = on ? { h1: { status: st, accounts: { subscription: { loggedIn: false }, cliKey: {}, verdicts: on } } } : {};
  await app._renderClaudeAccounts(pageCtx({ key: 'claude', body: card, st, hosts: on ? [{ id: 'h1', name: 'one' }] : [], chosen: on ? 'h1' : null, facts: { '': { status: st }, ...there } })); app._drawPrograms(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); return window.rows();
};
const R = (e) => e.getBoundingClientRect(), seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && R(e).width > 0;
window.rows = () => Object.fromEntries([...document.querySelectorAll('.prog-card .acct-key-row')].map((row) => {
  const rr = R(row), head = document.createElement('div'), nm = row.querySelector('.acct-key-name'); head.innerHTML = Cards.rowHeadHtml(row); let shown = 0; { const w = document.createTreeWalker(nm, NodeFilter.SHOW_TEXT); for (let n = w.nextNode(); n; n = w.nextNode()) for (let i = 0; i < n.length; i++) { const g = document.createRange(); g.setStart(n, i); g.setEnd(n, i + 1); const b = g.getBoundingClientRect(); if (b.width > 0 && b.left >= rr.left - 0.5 && b.right <= Math.min(rr.right, R(nm).right) + 0.5) shown++; } }
  const mid = (e) => { if (!seen(e)) return null; const b = R(e); return [b.left + b.width / 2, b.top + b.height / 2]; };
  return [row.dataset.id, { name: nm.textContent, shown, nameW: R(nm).width, h: rr.height, folds: getComputedStyle(row).getPropertyValue('--folds').trim() === '1', line: [...row.childNodes].filter((n) => !(n.classList && n.classList.contains('acct-words'))).map((n) => n.textContent).join(' ').replace(/\\s+/g, ' ').trim(), note: (row.querySelector('.acct-note') || {}).textContent || '', words: row.querySelector('.acct-words').textContent.trim(), chip: ((c) => c && { text: c.textContent.trim(), title: c.title, relogin: c.dataset.relogin, quiet: c.classList.contains('acct-login-quiet'), aria: c.getAttribute('aria-label') })(row.querySelector('.acct-words .acct-login-chip')),
    signs: [...row.querySelectorAll('.acct-flags .acct-flag')].map((b) => { const q = R(b), s = b.querySelector('svg'), tops = new Set(); for (const n of b.childNodes) if (n.nodeType === 3 || n.nodeName !== 'svg') { const g = document.createRange(); g.selectNodeContents(n); for (const c of g.getClientRects()) if (c.width > 0.5) tops.add(Math.round(c.top)); } const at = [q.left + q.width / 2, q.top + q.height / 2];
      return { f: b.dataset.f, text: b.textContent.trim(), tip: b.title, tone: (/\\bis-(warn|bad)\\b/.exec(b.className) || [])[1] || '', color: getComputedStyle(b).color, cursor: getComputedStyle(b).cursor, drawn: seen(b), w: q.width, h: q.height, svg: s ? [R(s).width, R(s).height] : null, lines: tops.size, inRow: q.left >= rr.left - 0.5 && q.right <= rr.right + 0.5 && q.top >= rr.top - 0.5 && q.bottom <= rr.bottom + 0.5, right: q.right, hit: !!document.elementFromPoint(at[0], at[1])?.closest('.acct-flag') && document.elementFromPoint(at[0], at[1]).closest('.acct-flag') === b, at }; }),
    head: [...head.querySelectorAll('.row-head-line')].map((x) => x.textContent), at: { star: mid(row.querySelector('.acct-def')), menu: mid(row.querySelector('.acct-menu')) }, imgs: row.querySelectorAll('img').length, old: (row.querySelector('.acct-usage') || { dataset: {} }).dataset.old || '' }];
}));
window.wide = () => { const c = document.querySelector('.prog-card'); return { scrollW: c.scrollWidth, clientW: c.clientWidth, card: Math.round(R(c).width) }; };
window.ready = true;`;
/** a stage: `variants` = { name: { ma?: the module's text, css?: the sheet's text } }, 'now' is the tree's own → { page(name, { lang, width, height, mobile }), ev, cdp, press, shot, errors, end } */
async function rowsStage(tag, variants = {}) {
  const { spawn } = await import('node:child_process'), esbuild = require(path.join(REPO, 'node_modules/esbuild')), WS = require(path.join(REPO, 'node_modules/ws')), dir = fs.mkdtempSync(path.join(os.tmpdir(), `vs-rows-${tag}-`)), all = { now: {}, ...variants };
  for (const [name, v] of Object.entries(all)) {
    await esbuild.build({ stdin: { contents: STAGE_PAGE, resolveDir: path.join(REPO, 'src/lib'), sourcefile: 'stage.js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2022', outfile: path.join(dir, name + '.js'), logLevel: 'silent', loader: { '.css': 'text' }, plugins: [{ name: 'stage', setup(b) {
      b.onResolve({ filter: /build-version\.js$/ }, () => ({ path: 'bv', namespace: 'stub' })); b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export const BUILD_VERSION = 'test';", loader: 'js' })); if (v.ma) b.onLoad({ filter: /src\/lib\/manage-agents\.js$/ }, () => ({ contents: v.ma, loader: 'js' })); } }] });
    fs.writeFileSync(path.join(dir, name + '.css'), v.css || CSS_SRC);
    for (const lang of ['en', 'zh', 'ja']) fs.writeFileSync(path.join(dir, `${name}-${lang}.html`), `<!doctype html><html data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="./${name}.css"></head><body style="margin:0"><script>localStorage.setItem('vibespace.lang', '${lang}');</` + `script><script src="./${name}.js"></` + 'script></body></html>');
  }
  const port = await freePort(), chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', '--remote-debugging-port=' + port, '--no-first-run', '--disable-gpu', '--hide-scrollbars', '--window-size=1100,760', '--user-data-dir=' + path.join(dir, 'chrome'), 'about:blank'], { stdio: 'ignore', env: CHROME_ENV });
  const end = () => { try { chrome.kill('SIGKILL'); } catch { } try { fs.rmSync(dir, { recursive: true, force: true }); } catch { } };
  try {
    // EVERY browser interaction is time-boxed: a gate suite that can hang forever on a loaded machine is worse than one that fails
    const race = (pr, ms, what) => Promise.race([pr, new Promise((_, rej) => { const t = setTimeout(() => rej(new Error(what + ' timed out after ' + ms + 'ms')), ms); if (t.unref) t.unref(); })]);
    const target = await waitPageTarget(port, { polls: 60, everyMs: 200 }); if (!target) throw new Error('chrome never came up on the devtools port');   // B-fcae: the one waiter
    const sock = new WS(target.webSocketDebuggerUrl); await race(new Promise((res, rej) => { sock.on('open', res); sock.on('error', rej); }), 15000, 'devtools socket');
    let seq = 0; const pend = new Map(), errors = []; sock.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); return; } if (m.method === 'Runtime.exceptionThrown') errors.push(m.params?.exceptionDetails?.exception?.description || 'exception'); });
    const cdp = (method, params = {}) => race(new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); sock.send(JSON.stringify({ id, method, params })); }), 30000, 'CDP ' + method);
    const ev = async (e) => { const r = await cdp('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'threw'); return r.result.value; };
    await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
    const page = async (name, { lang = 'en', width = 1100, height = 760, mobile = false } = {}) => { await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile }); await cdp('Page.navigate', { url: 'file://' + path.join(dir, `${name}-${lang}.html`) }); for (let i = 0; i < 100 && !(await ev('window.ready === true').catch(() => false)); i++) await new Promise((r) => setTimeout(r, 50)); };
    return { page, ev, cdp, errors, end: () => { try { sock.close(); } catch { } end(); }, draw: (o) => ev(`window.draw(${JSON.stringify(o)})`), shot: async () => (await cdp('Page.captureScreenshot', { format: 'png' })).data,
      press: async ([x, y]) => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); } };
  } catch (e) { end(); throw e; }
}
/** a section over a stage: skipped by name without a browser, red by name where it could not run */
async function onStage(tag, variants, run) { if (!CHROME) { console.log('  SKIP: no chrome binary on this machine (looked in /usr/bin/google-chrome{,-stable}, /usr/bin/chromium{,-browser})'); return; } let S = null; try { S = await rowsStage(tag, variants); await run(S); ck(`BROWSER ${tag}: no page exception`, S.errors.length === 0 || verdictOf(console.error('    ' + S.errors.slice(0, 3).join('\n    ')))); } catch (e) { fail++; console.error('  ✗ BROWSER ' + tag + ': its stage could not run - ' + e.message); } finally { S?.end(); } }
const cutOnce = (src, from, to, what) => { ck(`the control's place is there once: ${what}`, src.split(from).length === 2); return src.replace(from, () => to); };
const signOf = (r, f) => (r ? r.signs : []).find((x) => x.f === f) || null;

// ── §7 the sign-in's sign, measured in a real browser at 375×667 ───────────
// "it looks fine" from reading HTML is exactly the claim this project has been wrong about twice (an unsized inline SVG that ate a whole mobile row; a measurement that counted
// offsetHeight instead of looking).
console.log('— §7 the sign-in\'s words and its sign at 375x667 (headless chrome)');
await onStage('§7', {}, async (S) => {
  await S.page('now', { width: 375, height: 667, mobile: true });
  const chips = await S.ev(`(() => { const H = 3600e3, NOW = Date.now(), A = (id, name, ls) => ({ id, name, type: 'subscription', loginState: ls }), W = (a, o) => MA.loginExpiryChipHtml(a, o); return {
    ok: W(A('s', 'Account K', { state: 'ok', msLeft: 9 * 24 * H, refreshExpiresAt: NOW + 9 * 24 * H })), unknown: W(A('s', 'No claim', { state: 'unknown', msLeft: null, refreshExpiresAt: null })), none: W({ id: 's2b', name: 'Account N1', type: 'subscription' }),
    expiring: W(A('sub-00000000012d', 'Account P-01', { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: NOW + 17 * H })), expired: W(A('sub-00000000012e', 'Account O', { state: 'expired', msLeft: -4 * H, refreshExpiresAt: NOW - 4 * H })), out: W(A('sub-00000000012f', 'Wiped', { state: 'logged-out', msLeft: -9 * H, refreshExpiresAt: NOW - 9 * H })),
    pool: W({ id: 'pool-000000000100', name: 'Pool one', type: 'pooled', pooled: true, loginState: { state: 'expiring', msLeft: 40 * 60e3, refreshExpiresAt: NOW + 40 * 60e3, worstId: 'sub-00000000012d', worstName: 'Account P-01' } }),
    host: W(A('sub-00000000012d', 'Account P-01', { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: NOW + 17 * H }), { local: false }), hostDead: W(A('sub-00000000012e', 'Account O', { state: 'expired', msLeft: -4 * H, refreshExpiresAt: NOW - 4 * H }), { local: false }),
    xss: W({ id: '"><img src=x onerror=alert(1)>', name: 'x', type: 'subscription', loginState: { state: 'expiring', msLeft: 2 * H, refreshExpiresAt: NOW + 2 * H, worstName: '<b>evil</b>' } }) }; })()`);
  ck('BROWSER: an ok / unknown / absent login says NOTHING (only a real deadline speaks)', chips.ok === '' && chips.unknown === '' && chips.none === '');
  ck('BROWSER: expiring / expired / logged-out each say so', gateOf(/login expires in 17 h/.test(chips.expiring)) && gateOf(/login expired/.test(chips.expired)) && verdictOf(/login signed out/.test(chips.out)));
  ck('BROWSER: on another machine only the DEAD state is said (an expiry warning about this machine there would be noise)', chips.host === '' && chips.hostDead !== '');
  ck("BROWSER: a pool's words name the member that earned them and sign THAT member in", gateOf(/Account P-01/.test(chips.pool)) && verdictOf(/data-relogin="sub-00000000012d"/.test(chips.pool)));
  ck('BROWSER: XSS - the account id and the member name are escaped in the attribute and the text', !/<img src=x/.test(chips.xss) && gateOf(/data-relogin="&quot;&gt;&lt;img/.test(chips.xss)) && verdictOf(/&lt;b&gt;evil/.test(chips.xss)));
  const N = Date.now(), dead = { state: 'expired', msLeft: -4 * H, refreshExpiresAt: N - 4 * H };
  const rows = await S.draw({ width: 351, accts: [{ id: 'exp', name: 'Account P-01', email: 'you@example.com', loggedIn: true, loginState: { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: N + 17 * H } }, { id: 'dead', name: 'Account O', email: 'old@example.com', loggedIn: true, loginState: dead }, { id: 'pool', type: 'pooled', pooled: true, name: 'Pool one', members: ['dead'], current: 'dead', loginState: { ...dead, worstId: 'dead', worstName: 'Account O' } }] });
  const e = signOf(rows.exp, 'signin'), d = signOf(rows.dead, 'signin'), vw = await S.ev('innerWidth');
  ck(`BROWSER: viewport is really 375 CSS px (${vw})`, vw === 375);
  ck(`BROWSER: the sign's icon is small, not viewBox-sized (${d && d.svg}) - the row-eating shape; the one that will end needs none`, !!d && !!d.svg && d.svg.every((x) => x >= 8 && x <= 16));
  ck(`BROWSER: each sign stands inside its row and the viewport, on one line (${e && e.right.toFixed(0)}, ${e && e.h.toFixed(0)} px high)`, [e, d].every((x) => !!x && x.inRow && x.right <= 375 && x.h <= 34 && x.lines <= 1));
  ck(`BROWSER: rows stay row-sized with it (${Object.values(rows).map((r) => Math.round(r.h)).join('/')}px)`, Object.values(rows).every((r) => r.h > 20 && r.h < 90));
  ck('BROWSER: it reads as clickable and its centre actually hits it', [e, d].every((x) => x.cursor === 'pointer' && x.hit));
  ck(`BROWSER: what has ended is the bad tone, what will end the warning one, and they differ (${d && d.color} vs ${e && e.color})`, d.tone === 'bad' && e.tone === 'warn' && d.color !== e.color);
  ck('BROWSER: the one that will end says when, in words, the one that has ended says what to do («Sign in»)', e.text === 'sign-in: 17h left' && /ends in 17h/.test(e.tip) && d.text === 'Sign in' && /has ended/.test(d.tip));
  ck('BROWSER: a pool never says it a second time: its member\'s row below it does, and the pool\'s count is short by it', rows.pool.signs.length === 0 && /0\/1/.test(rows.pool.line), );
  await S.press(e.at); await S.press(d.at); const did = await S.ev('window.pressed'); ck(`BROWSER: a press on each signs THAT account in (${did.join(', ')})`, did.join() === 'relogin:exp,relogin:dead');
});

// §8 the owner's screenshot: a ~190 px red clock above "订阅自 … 起已失效 · 重新检查". The account of a lapsed subscription, one whose sign-in ends, and a pool, at the owner's width; the CONTROL takes the
// sizes off the icons, as they were, and must see the wide clock.
console.log('— §8 a LAPSED subscription at the owner\'s width (zh, headless chrome; lane lapsed-chip-size 2026-10-09)');
await onStage('§8', {}, async (S) => {
  await S.page('now', { lang: 'zh' }); const N = Date.now();
  const rows = await S.draw({ width: 1000, accts: [{ id: 'lap', name: 'Account U', email: 'account-u@example.com', loggedIn: true, subscriptionType: 'max', serve: { state: 'lapsed', since: N - 15 * H, why: 'Canceled' } }, { id: 'exp', name: 'Account P-01', loggedIn: true, loginState: { state: 'expiring', msLeft: 17 * H, refreshExpiresAt: N + 17 * H } }, { id: 'pool', type: 'pooled', pooled: true, name: 'Pool two', members: ['lap'], current: 'lap' }] }), lap = signOf(rows.lap, 'serve');
  ck(`BROWSER §8: the row says it by a sign, in zh in its tooltip and at the head of its «…» («${lap && lap.tip.slice(0, 40)}»), with the way to look again`, !!lap && /订阅/.test(lap.tip) && /重新检查/.test(lap.tip) && rows.lap.head.some((x) => /订阅/.test(x)) && lap.tone === 'bad');
  ck(`BROWSER §8: its icon is small (${lap && lap.svg} ≤ 16x16), not the column`, !!lap && lap.svg.every((x) => x >= 8 && x <= 16));
  ck(`BROWSER §8: every row stays row-sized (${Object.values(rows).map((r) => Math.round(r.h)).join('/')} px)`, Object.keys(rows).length === 3 && Object.values(rows).every((r) => r.h > 20 && r.h < 66));
  await S.press(lap.at); ck('BROWSER §8: a press on it looks at THAT account again', (await S.ev('window.pressed')).join() === 'asked:/api/usage/refresh:{"account":"lap"}', await S.ev('window.pressed'));
  const base = await S.ev(`(() => { const st = document.createElement('style'); st.textContent = '.acct-flag { width: auto !important; max-width: none !important; } .acct-flag svg { width: auto !important; height: auto !important; max-width: none !important; }'; document.head.append(st); for (const s of document.querySelectorAll('.acct-flag svg')) { s.removeAttribute('width'); s.removeAttribute('height'); } const r = window.rows(); st.remove(); return r; })()`), was = signOf(base.lap, 'serve');
  ck(`BROWSER §8 CONTROL: with the sizes off the icon it draws the owner's wide clock (${was && was.svg})`, !!was && was.svg[0] > 16);
});

// §9 the owner's phone: a ~215 px list drew every name as ONE character and the sign-in's words one character a line. Below 320 px each account is a folded LINE (style.css `--folds`, src/lib/account-folds.js):
// the name, its signs, tiny rings, its «…»; a press opens it. The CONTROL is the same page with that rung cut out of the sheet.
console.log('— §9 the account rows at the owner\'s PHONE width (215 / 180 px, headless chrome; lane accounts-rows-narrow 2026-10-13)');
{
  const RUNG = '@container prog (max-width: 319.98px) {', noRung = CSS_SRC.split(RUNG).join('@container prog (max-width: 0px) {');
  ck(`§9 the control cut the folded line's rung out of style.css (${CSS_SRC.split(RUNG).length - 1} places)`, CSS_SRC.split(RUNG).length > 1 && !noRung.includes(RUNG));
  await onStage('§9', { before: { css: noRung } }, async (S) => {
    const N = Date.now(), u = (a, b, o = {}) => ({ fetchedAt: N, fiveHour: { utilization: a, resetsAt: Math.round((N + 2 * H) / 1000) }, sevenDay: { utilization: b, resetsAt: Math.round((N + 50 * H) / 1000) }, ...o }), sub = (id, name, o) => ({ id, name, loggedIn: true, subscriptionType: 'max', ...o });
    const accts = [{ id: 'pool-000000000100', type: 'pooled', pooled: true, name: 'Pool one 001', members: ['sub-00000000012d', 'sub-000000000131'], current: 'sub-00000000012d' }, sub('sub-00000000012d', 'Account P-01', { email: 'account-p01@example.com', loginState: { state: 'expiring', msLeft: 12 * H, refreshExpiresAt: N + 12 * H } }), sub('sub-00000000012e', 'Account T-01', { email: 'account-t01@example.com' }), sub('sub-00000000012f', 'Account B-02', { email: 'account-b02@example.com' }), sub('sub-000000000131', 'Account X-01', { email: 'account-x@example.com', loginState: { state: 'logged-out', msLeft: -H, refreshExpiresAt: N - H } }), { id: 'acct-000000000109', type: 'api', name: 'Account K-01', tail: 'a1b2', loggedIn: true }];
    const usage = { 'sub-00000000012d': u(0.62, 0.4, { overage: { inUse: true, asOf: N } }), 'sub-00000000012e': u(0.5, 1), 'sub-00000000012f': u(1, 0.02) };
    const at = async (name, width) => { await S.page(name, { width: 700, height: 1000 }); const rows = await S.draw({ accts, usage, width }); return { rows, list: Object.entries(rows), wide: await S.ev('window.wide()') }; }, sum = (m) => m.list.map(([id, r]) => `${id.slice(-3)} ${Math.round(r.nameW)}px/${r.shown}ch`).join(', ');
    for (const w of [215, 180]) {
      // (a card of 180 px is narrower than the side panel opens with. An account that is paying extra AND has to sign in soon says both there, and its name has what is left: four characters and more; each other one its six)
      const a = await at('now', w), least = (r) => (w === 180 && r.signs.filter((x) => x.drawn).length > 1 ? 4 : 6);
      ck(`BROWSER §9 @${w}: every name keeps ≥ 6 of its 12 characters, at 180 one with two signs ≥ 4 (${sum(a)})`, a.list.length === 6 && a.list.every(([, r]) => r.name.replace(/\s+/g, ' ').trim().length === 12 && r.shown >= least(r) && r.folds) && a.list.filter(([, r]) => least(r) < 6).length === (w === 180 ? 1 : 0));
      ck(`BROWSER §9 @${w}: each account is ONE line (${a.list.map(([, r]) => Math.round(r.h)).join('/')} px)`, a.list.every(([, r]) => r.h <= 46));
      const signs = a.list.filter(([, r]) => r.signs.length), said = (r, x) => r.head.some((h) => h && x.tip.includes(h.slice(0, 12)));
      ck(`BROWSER §9 @${w}: the first sign of a row stands whole on its line and can be pressed; one there is no room for is said at the head of the «…»`, signs.length >= 2 && signs.every(([, r]) => r.signs[0].lines <= 1 && r.signs[0].inRow && r.signs[0].hit && r.signs.slice(1).every((x) => (x.hit && x.inRow) || said(r, x))) || verdictOf(console.error('    ' + JSON.stringify(signs.map(([id, r]) => [id, r.signs.map((x) => [x.f, x.hit, x.tip]), r.head])))));
      ck(`BROWSER §9 @${w}: nothing runs sideways out of the card (${a.wide.scrollW} ≤ ${a.wide.clientW})`, a.wide.scrollW <= a.wide.clientW && a.wide.card === w);
      await S.ev(`(() => { window.clicks = []; document.addEventListener('click', (e) => { if (!e.isTrusted) return; const row = e.target.closest('.acct-key-row'), hit = e.target.closest('.acct-menu, .acct-flag'); window.clicks.push((row ? row.dataset.id : '-') + ':' + (hit ? (hit.dataset.f || 'menu') : '-')); }, true); return 1; })()`);
      const want = []; for (const [id, r] of a.list) { await S.press(r.at.menu); want.push(id + ':menu'); await S.ev(`document.querySelectorAll('.context-menu').forEach((x) => x.remove())`); for (const x of r.signs.filter((q) => q.drawn && q.f === 'signin')) { await S.press(x.at); want.push(id + ':signin'); } }
      const got = await S.ev('window.clicks'); ck(`BROWSER §9 @${w}: the presses on the «…» and on the signs land on their own row (${got.length} presses)`, JSON.stringify(got) === JSON.stringify(want) || verdictOf(console.error('    got ' + JSON.stringify(got) + '\n    want ' + JSON.stringify(want))));
      const b = await at('before', w); ck(`BROWSER §9 CONTROL @${w}: without the rung an account takes several lines there, or its name is squeezed (${sum(b)}; ${b.list.map(([, r]) => Math.round(r.h)).join('/')} px)`, b.list.every(([, r]) => !r.folds) && b.list.some(([, r]) => r.h > 46 || r.shown < 6));
    }
    for (const w of [420, 340]) { const shots = []; for (const name of ['now', 'before']) { await at(name, w); shots.push(await S.shot()); } ck(`BROWSER §9 @${w}: at and above 320 px that rung changes nothing (pixel for pixel, ${shots[0].length} b64 chars)`, shots[0] === shots[1]); }
  });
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

  // THE ROW (the real roster, the real sheet): a token in the place of a sign-in. RED controls: the first verdict on the owner's row (a dead login), and the token's last day said twice
  const maSrc = MA_SRC;
  ck('CENSUS: t(\'long-lived token only\') has its two makers in manage-agents.js (the chip; the words of a token row with no chip), the last day\'s key once, and the line at the head of the «…» once', (maSrc.match(/\? t\('long-lived token only'\)|: t\('long-lived token only'\)/g) || []).length === 2 && (maSrc.match(/t\('long-lived token only · ends in \{left\}'/g) || []).length === 1 && (maSrc.match(/t\('long-lived token only, \{n\} days left'/g) || []).length === 1);
  ck('WIRING: the row\'s words come from identWords / oatTagHtml / loginExpiryChipHtml, all with { local: !selectedHost }', gateOf(/identWords\(a, \{ email: [^\n]*, local: !selectedHost \}\)/.test(maSrc)) && gateOf(maSrc.includes('oatTagHtml(a, { local: !selectedHost })')) && verdictOf(/loginExpiryChipHtml\(a, \{ local: !selectedHost \}\)/.test(maSrc)));
  await onStage('§10', { twice: { ma: cutOnce(maSrc, "(oatEndOnChip(a, { local }) ? '' : ` <span", "(false ? '' : ` <span", 'the countdown\'s step-aside') } }, async (S) => {
    const NOWB = Date.now(), LS = { ...loginState(OWNER, NOW, { oat: oatOf(5 * D) }), refreshExpiresAt: NOWB - 3 * D, oatValidUntil: NOWB - 5 * D + TTL }, LS_NEAR = { state: 'oat-only', msLeft: 20 * H, refreshExpiresAt: NOWB - 3 * D, oatValidUntil: NOWB + 20 * H };
    const F = (o) => ({ oat: true, oatDaysLeft: 360, loginState: LS, ...o }), LIST = [F({ id: 'A', name: 'Account W1', loggedIn: false }), F({ id: 'B', name: 'Account H1', loggedIn: true, subscriptionType: 'max', email: 'you@example.com' }), F({ id: 'Ae', name: 'Account I1', loggedIn: false, email: 'you@example.com' }), F({ id: 'amber', name: 'Account O1', loggedIn: true, subscriptionType: 'max', oatDaysLeft: 12, email: 'you@example.com' }),
      F({ id: 'bare', name: 'Account T1', loggedIn: false, loginState: { state: 'unknown' } }), F({ id: 'noted', name: 'Account N2', loggedIn: true, subscriptionType: 'max', email: 'you@example.com', note: '3548 09' }), F({ id: 'last', name: 'Account L2', loggedIn: true, subscriptionType: 'max', oatDaysLeft: 0.8, loginState: LS_NEAR, email: 'you@example.com', note: '3548 09' }),
      { id: 'old', name: 'Account X (base verdict)', loggedIn: true, loginState: { ...loginState(OWNER, NOW), refreshExpiresAt: NOWB - 3 * D } }, { id: 'pool', type: 'pooled', pooled: true, name: 'Pool one', members: ['old'], current: 'old' }];
    const said = (r) => [r.line, ...r.signs.map((x) => x.tip), ...r.head].join(' | '), once = (r, w) => r.head.join(' | ').split(w).length - 1 === 1;
    await S.page('now'); const en = await S.draw({ width: 520, accts: LIST }); for (const k of ['A', 'B', 'last']) console.log(`    en ${k}: line «${en[k].line}» · signs ${JSON.stringify(en[k].signs.map((x) => [x.f, x.text, x.tone]))} · head ${JSON.stringify(en[k].head)}`);
    ck('BROWSER row A (login gone, token valid, no e-mail): NOTHING on its line — no sign, no «not logged in», no word of the token; at the head of its «…» the token is said once, with its days', en.A.signs.length === 0 && !/token|not logged in/i.test(en.A.line) && once(en.A, 'long-lived token only, 360 days left') && !/not logged in/i.test(said(en.A)));
    ck('BROWSER row A with a known e-mail: the e-mail at the head, the rest the same', en.Ae.head[0] === 'you@example.com' && en.Ae.signs.length === 0 && once(en.Ae, 'long-lived token'));
    ck('BROWSER row B (an expired login that still parses + a valid token): e-mail · plan at the head, the token once, no sign', /^you@example\.com · Max/.test(en.B.head[0]) && en.B.signs.length === 0 && once(en.B, 'long-lived token only, 360 days left'));
    ck('BROWSER: its quiet words keep the two facts for who asks (the screen reader\'s name, the tooltip: until when, and what alone needs a sign-in)', !!en.A.chip && en.A.chip.quiet && en.A.chip.text === '' && en.A.chip.aria === 'long-lived token only' && /sessions keep running on its long-lived token \(valid until/.test(en.A.chip.title) && /only the quota refresh/.test(en.A.chip.title) && en.A.chip.relogin === 'A');
    ck('BROWSER: a token in its last 30 days is a sign with its days («token: 12d left»), in the warning tone; a press opens the account\'s token', signOf(en.amber, 'token')?.text === 'token: 12d left' && signOf(en.amber, 'token').tone === 'warn' && /ends in 12 days/.test(signOf(en.amber, 'token').tip) && (await S.press(signOf(en.amber, 'token').at), (await S.ev('window.pressed')).join() === 'token:amber'));
    ck('BROWSER: a token row with no sign-in file at all says the word once, as before', en.bare.signs.length === 0 && once(en.bare, 'long-lived token only') && en.bare.chip === null);
    ck('BROWSER r2: the note of a quiet row stands alone under the name', en.noted.signs.length === 0 && en.noted.note === '3548 09');
    const last = signOf(en.last, 'signin');
    ck('BROWSER r2: the token\'s LAST DAY is said once — ONE sign with the time left («sign-in: 20h left»), its tooltip saying what ends and how to make a new one, no second sign for the days, the note under the name', en.last.signs.length === 1 && last?.text === 'sign-in: 20h left' && last.tone === 'warn' && /long-lived token only · ends in 20 h/.test(last.tip) && /expires in 0\.8 days — re-mint it/.test(last.tip) && en.last.note === '3548 09');
    ck('BROWSER: RED control — the first verdict on the same row is the bad sign «Sign in» (a login that has ended), and its pool can serve nobody', signOf(en.old, 'signin')?.text === 'Sign in' && signOf(en.old, 'signin').tone === 'bad' && /0\/1/.test(en.pool.line));
    const host = await S.draw({ width: 520, accts: LIST.slice(0, 2), on: { A: { usable: true, how: 'oat' }, B: { usable: true, how: 'oat' } } });
    ck('BROWSER: with another machine chosen the same accounts run there on the token: no sign, the token once', ['A', 'B'].every((k) => host[k] && host[k].signs.length === 0 && once(host[k], 'by its long-lived token')));
    await S.page('now', { lang: 'zh' }); const zh = await S.draw({ width: 520, accts: LIST });
    ck('BROWSER zh rows A / B: 「仅长期 token」 once at the head, nothing on the line, no 未登录', ['A', 'B'].every((k) => zh[k].signs.length === 0 && once(zh[k], '仅长期 token') && !/未登录|token/.test(zh[k].line) && !/未登录/.test(said(zh[k]))) && zh.A.chip.aria === '仅长期 token');
    await S.page('twice'); const twice = await S.draw({ width: 520, accts: LIST }); ck('BROWSER r2: RED control — with the step-aside cut, the last day is said twice (a second sign)', twice.last.signs.length === 2 && !!signOf(twice.last, 'token'));
    if (process.env.LOGIN_OAT_SHOTS) for (const lang of ['en', 'zh']) { await S.page('now', { lang }); await S.draw({ width: 520, accts: LIST }); fs.writeFileSync(path.join(process.env.LOGIN_OAT_SHOTS, `rows-${lang}.png`), Buffer.from(await S.shot(), 'base64')); }
  });
}
// §11 A TOKEN THAT WAS WRITTEN INTO THE ACCOUNT'S FOLDER (lane oat-chip-words, 2026-10-15, owner: "哪有人在这种提示的地方写这么长的废话的，就写长期token不就行了？"). Verified, it asks nothing of the person: no sign, its
// days at the head of the «…». HELD (this Claude Code is not cleared for it yet) it is one sign whose tooltip says what holds it. RED control = the same file with the quiet verdict cut. The side panel at 236 and 176 px, a phone at 360.
console.log('— §11 a token in the account\'s folder, and a sign-in that is refused (desk + phone)');
await onStage('§11', { loud: { ma: cutOnce(MA_SRC, "      const quiet = !near && !held;\n", "      const quiet = false;\n", 'the in-folder quiet verdict') } }, async (S) => {
  const D = 86400e3, N = Date.now(), ls = { state: 'oat-only', login: 'logged-out', msLeft: 300 * D, refreshExpiresAt: N - 9 * H, oatValidUntil: N + 300 * D, oatFile: true };
  const accts = [{ id: 'W', name: 'Account M', oat: true, oatDaysLeft: 300, loggedIn: false, oatFile: { state: 'written', cli: '2.1.296' }, loginState: ls, email: 'account-m@example.com' }, { id: 'Hd', name: 'Account K', oat: true, oatDaysLeft: 300, loggedIn: false, oatFile: { state: 'held', reason: 'cli-unmeasured', cli: '2.1.301' }, loginState: ls, email: 'account-k@example.com' },
    // row B-f892: the newest sign-in in the row's folder is not known to be its own, or is another account's: the pool's own words are the row's
    ...['unproven', 'elsewhere'].map((leaving, i) => ({ id: leaving, name: 'Account ' + 'NP'[i], loggedIn: true, loginState: { state: 'ok', msLeft: 20 * D, refreshExpiresAt: N + 20 * D }, leaving, email: `account-${'np'[i]}@example.com` }))];
  const NOUN = { en: 'Long-lived token', zh: '长期 token', ja: '長期トークン' }, LEAD = { en: ['Written to this account’s folder; CLI 2.1.296 verified', 'Written to this account’s folder, but Claude Code 2.1.301 is not in this VibeSpace’s records yet'], zh: ['已写入此账号目录；CLI 2.1.296 已验', '已写入这个账号的文件夹，但 Claude Code 2.1.301 还不在'], ja: ['このアカウントのフォルダ', 'このアカウントのフォルダに書き込み済みですが、Claude Code 2.1.301 はまだ'] };
  const fits = (r, f) => { const x = signOf(r, f); return !!x && x.lines <= 1 && x.inRow && x.hit; };
  for (const lang of ['en', 'zh', 'ja']) for (const [where, width, o] of [['the side panel', 236, {}], ['the narrowest side panel', 176, {}], ['a phone', 336, { width: 360, height: 760, mobile: true }]]) {
    await S.page('now', { lang, ...o }); const r = await S.draw({ accts, width }), hd = signOf(r.Hd, 'signin');
    if (where === 'the side panel') console.log(`    ${lang}: W ${JSON.stringify(r.W.head)} · Hd «${hd && hd.tip.slice(0, 130)}» · unproven «${(signOf(r.unproven, 'signin') || {}).tip}»`);
    ck(`BROWSER ${lang}, ${where} (${width} px): a verified token is no sign at all, its days said at the head of the «…»; its quiet words keep the facts`, r.W.signs.length === 0 && r.W.head.some((x) => x.includes('300')) && !!r.W.chip && r.W.chip.quiet && r.W.chip.title.startsWith(LEAD[lang][0]));
    ck(`BROWSER ${lang}, ${where}: a HELD one is one sign, whole in its row, its words 「${NOUN[lang]}」 first and what holds it behind (never «unmeasured», never «verified»)`, fits(r.Hd, 'signin') && hd.tip.startsWith(NOUN[lang] + ' · ' + LEAD[lang][1]) && !hd.tip.includes('2.1.296') && r.Hd.chip.relogin === 'Hd');
    ck(`BROWSER ${lang}, ${where}: a row whose newest sign-in is refused is a sign that says why, whole, and its press signs in again (B-f892; the bad tone where it cannot be matched, the warning one where it may still settle by itself)`, [['unproven', 'bad'], ['elsewhere', 'warn']].every(([k, tone]) => fits(r[k], 'signin') && signOf(r[k], 'signin').tone === tone && signOf(r[k], 'signin').tip.length > 12 && r[k].head.some((x) => x === signOf(r[k], 'signin').tip)) && (await S.press(signOf(r.unproven, 'signin').at), (await S.ev('window.pressed')).join() === 'relogin:unproven'));
  }
  await S.page('loud'); const loud = await S.draw({ accts, width: 236 }); ck('BROWSER: RED control — with the quiet verdict cut, the verified token is a sign on the line again', loud.W.signs.length === 1);
});
console.log('— §12 the row says why its reading ages: never probed / the last probe failed (lane auto-cli-oat-unprobeable)');
// The owner (2026-10-22): «为什么现在开始出现很多长时间没刷新过用量信息的账户 因为一直没用到过吗？» — six token-only rows read 35–48 h old and the row said only the age. An account that the probe cannot prove says so at the
// head of its «…» (row B-6631: an old figure on the line is «≈64%» and nothing else) and in its quiet words; a probeable account whose last probe failed says why, until a reading newer than that failure lands.
// RED CONTROL = the module with the note's helper cut back to nothing.
{
  const PROBE_CUT = cutOnce(MA_SRC, "export function acctProbeNote(a) {\n  if (!a || typeof a !== 'object') return null;", 'export function acctProbeNote(a) {\n  return null;', 'the probe note\'s helper');
  ck('§12 WIRING: the row stamps the note on its usage cell and draws the cell with it; the poll\'s repaint hands the stamp back',
    gateOf(MA_SRC.includes("const probeNote = !selectedHost && usageStamp && usageStamp.src === 'accounts' && usageStamp.key === a.id ? acctProbeNote(a) : null;")) && gateOf(MA_SRC.includes('${probeNoteAttrs(probeNote)}')) && gateOf(MA_SRC.includes('usageHtml(rowSnap.u, rowSnap.est, probeNote)'))
    && gateOf(MA_SRC.includes('const html = this._acctUsageHtml(snap.u, snap.est, probeNoteOfCell(cell.dataset), snap.backend);')) && verdictOf(MA_SRC.includes('const usageHtml = (u, est, probeNote = null) => this._acctUsageHtml(u, est, probeNote);')));
  await onStage('§12', { mute: { ma: PROBE_CUT } }, async (S) => {
    const D = 86400e3, N = Date.now(), u = (ageMs) => ({ fetchedAt: N - ageMs, fiveHour: { utilization: 0.2, resetsAt: Math.round((N + 2 * H) / 1000) }, sevenDay: { utilization: 0.4, resetsAt: Math.round((N + 50 * H) / 1000) } });
    const LS_OAT = { state: 'oat-only', login: 'expired', msLeft: 300 * D, refreshExpiresAt: N - 3 * D, oatValidUntil: N + 300 * D }, LS_OK = { state: 'ok', msLeft: 20 * D, refreshExpiresAt: N + 20 * D }, T = (o) => ({ oat: true, oatDaysLeft: 300, loggedIn: true, loginState: LS_OAT, ...o }), P = (o) => ({ loggedIn: true, loginState: LS_OK, probeEligibility: 'probeable', ...o });
    const accts = [T({ id: 'O', name: 'Account I', oatCli: { cli: '2.1.308', measured: false }, probeEligibility: 'unprobeable:cli-unmeasured' }), T({ id: 'N', name: 'Account J', probeEligibility: 'unprobeable:oat-no-profile' }), T({ id: 'Q', name: 'Account V', loginState: { ...LS_OAT, login: 'none', oatFile: true }, oatFile: { state: 'written', cli: '2.1.306' }, oatCli: { cli: '2.1.306', measured: true }, probeEligibility: 'probeable' }),
      P({ id: 'F', name: 'Account K', probe: { at: N - H, ok: false, why: 'exit 1: Not logged in · Please run /login' } }), P({ id: 'X', name: 'Account D', probe: { at: N - H, ok: false, why: 'exit 1: <img src=x onerror="window.__xss=1">' } }), P({ id: 'S', name: 'Account L', probe: { at: N - 5 * H, ok: false, why: 'exit 1: older than the reading' } }), P({ id: 'K', name: 'Account Y' })];
    const usage = { O: u(35 * H), N: u(40 * H), Q: u(20 * 60e3), F: u(3 * H), X: u(3 * H), S: u(1.5 * H), K: u(2 * H) };
    const W = {
      en: { never: 'Long-lived token only, and Claude Code 2.1.308 isn’t cleared for it on this machine yet: can’t be probed — refreshes when a session uses it', noProfile: 'Long-lived token only, without the profile scope: can’t be probed — refreshes when a session uses it', failed: 'Last probe failed: ' },
      zh: { never: '只有长期 token，而 Claude Code 2.1.308 还没有在本机为它确认通过：无法探测——会话使用它时会刷新', noProfile: '仅长期 token（无 profile 权限）：无法主动探测，用到时才刷新', failed: '上次探测失败：' },
      ja: { never: '長期トークンのみで、Claude Code 2.1.308 はまだこのマシンでその確認が通っていません：調べられません——セッションが使うときに更新されます', noProfile: '長期トークンのみ（profile 権限なし）：自動では確認できません。セッションで使われたときに更新されます', failed: '前回の確認に失敗しました：' },
    };
    const has = (r, w) => r.head.some((x) => x.includes(w)), read = (r) => r.head.length > 0;
    for (const lang of ['en', 'zh', 'ja']) {
      const w = W[lang]; await S.page('now', { lang }); const R = await S.draw({ accts, usage, width: 520 }); console.log(`    ${lang} O head ${JSON.stringify(R.O.head)}\n    ${lang} F head ${JSON.stringify(R.F.head)}`);
      ck(`§12 BROWSER ${lang}: a token-only row's old figures say at the head of its «…» that it is not probed and why (Claude Code 2.1.308 not cleared on this machine yet), refreshed by use; its line has no sign for it`, has(R.O, w.never) && R.O.signs.length === 0 && !R.O.line.includes(w.never));
      ck(`§12 BROWSER ${lang}: …its quiet words END with the same sentence (after the facts that lead them)`, R.O.chip.title.endsWith(' · ' + w.never) && R.O.chip.title.length > w.never.length + 30 && R.O.chip.relogin === 'O');
      ck(`§12 BROWSER ${lang}: a probeable row whose last probe failed says why («${w.failed}<why>»)`, has(R.F, w.failed + 'exit 1: Not logged in · Please run /login'));
      ck(`§12 BROWSER ${lang}: a markup-shaped why is TEXT (escHtml) — no element, no script ran`, has(R.X, w.failed + 'exit 1: <img src=x onerror="window.__xss=1">') && R.X.imgs === 0 && (await S.ev('window.__xss')) !== 1);
      ck(`§12 BROWSER ${lang}: a failure OLDER than the reading is not said; a row with no failure says nothing new`, read(R.S) && !has(R.S, w.failed) && read(R.K) && !has(R.K, w.failed) && !has(R.K, w.never));
      ck(`§12 BROWSER ${lang}: a token without the profile scope says THAT, in both places`, has(R.N, w.noProfile) && R.N.chip.title.endsWith(' · ' + w.noProfile));
      ck(`§12 BROWSER ${lang}: THE ADDENDUM — a token-only row the probe CAN prove (profile, measured CLI, written in its folder) says nothing new`, read(R.Q) && !has(R.Q, w.noProfile) && !has(R.Q, w.never) && !/can’t be probed|无法主动探测|自動では確認できません/.test(R.Q.head.join(' ') + ' ' + (R.Q.chip || {}).title));
      const again = await S.ev(`(async () => { app._accountUsage = ${JSON.stringify({ ...usage, O: { ...usage.O, fiveHour: { ...usage.O.fiveHour, utilization: 0.31 } } })}; const n = app._repaintRosterUsage(); app._drawPrograms(); return { n, rows: window.rows() }; })()`);
      ck(`§12 BROWSER ${lang}: the poll's repaint (_repaintRosterUsage) keeps the note`, again.n >= 1 && has(again.rows.O, w.never) && /31%/.test(again.rows.O.line));
    }
    await S.page('mute'); const base = await S.draw({ accts, usage, width: 520 });
    ck('§12 BROWSER: RED control — without the helper neither the head nor the quiet words say it, nor «last probe failed»', read(base.O) && !has(base.O, W.en.never) && !base.O.chip.title.includes(W.en.never) && !has(base.F, W.en.failed));
  });
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
