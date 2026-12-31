#!/usr/bin/env node
// Account-verdict MATRIX (B-f531, 2.244.0) — the single evaluateOnHost
// authority, exercised across every combination that produced a field
// incident: linked / host-held / both (held wins) / identity-mismatch /
// never-signed-in / ship gate / dial / api-key. Six incidents happened
// because this matrix only ever ran in users' browsers; now it runs here.
import './scratch.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { versionsBefore } from './lib/oat-fixture.mjs'; // B-5e52
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-verdicts-'));
const AccountManager = require('../src/accounts.js');
waitEverySave(AccountManager.AccountManager || AccountManager);
const AM = AccountManager.AccountManager || AccountManager;
const accounts = new AM({ dataDir: tmp, onChange: () => {} });

let pass = 0, fail = 0;
const check = (name, cond) => { if (typeof cond !== 'boolean') throw new TypeError(`check: its condition is a ${typeof cond}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (cond) { pass++; console.log('  ✓ ' + name); } else { fail++; console.log('  ✗ ' + name); } };

// ── fixtures ──
// API key account
const api = accounts.add({ name: 'Key A', key: 'sk-ant-api03-' + 'x'.repeat(80) });
// Subscription LOGGED IN locally (fabricate a creds dir with the marker)
const subIn = accounts.createSubscription({ name: 'SubIn' });
fs.writeFileSync(path.join(accounts.subDir(subIn.id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', expiresAt: Date.now() + 3600e3 } }));
accounts.setEmail(subIn.id, 'alice@example.com');
// Subscription NEVER signed in (empty dir)
const subOut = accounts.createSubscription({ name: 'SubOut' });
accounts.setEmail(subOut.id, 'bob@example.com');

const evalV = (a, facts, opts) => accounts.evaluateOnHost(accounts.get(a.id), facts, opts || {});
const F = (over = {}) => ({ subscription: { email: 'machine@example.com' }, codex: { email: '' }, hostSubs: [], hostSubEmails: {}, transport: 'ssh', ...over });

console.log('── local ──');
check('api key local → local-env', verdictOf((() => { const v = evalV(api, null); return v.usable && v.how === 'local-env'; })()));
check('logged-in sub local → local-env', verdictOf((() => { const v = evalV(subIn, null); return v.usable && v.how === 'local-env'; })()));
check('never-signed-in sub local → blocked', verdictOf((() => { const v = evalV(subOut, null); return !v.usable && v.reason === 'never-signed-in'; })()));

console.log('── remote ──');
check('api key remote → ship (always)', verdictOf((() => { const v = evalV(api, F()); return v.usable && v.how === 'ship'; })()));
check('sub remote, nothing on host, no opt-in → ship-disabled', verdictOf((() => { const v = evalV(subIn, F()); return !v.usable && v.reason === 'ship-disabled'; })()));
check('sub remote + opt-in → ship', verdictOf((() => { const v = evalV(subIn, F(), { allowShip: true }); return v.usable && v.how === 'ship'; })()));
check('sub remote + opt-in + DIAL → dial-no-ship', verdictOf((() => { const v = evalV(subIn, F({ transport: 'dial' }), { allowShip: true }); return !v.usable && v.reason === 'dial-no-ship'; })()));
check('never-signed-in sub remote, nothing on host → never-signed-in', verdictOf((() => { const v = evalV(subOut, F()); return !v.usable && v.reason === 'never-signed-in'; })()));

console.log('── email-linked ──');
check('email matches machine login → host-login', verdictOf((() => { const v = evalV(subIn, F({ subscription: { email: 'ALICE@example.com' } })); return v.usable && v.how === 'host-login' && v.linked; })()));
check('linked works even when NOT logged in locally (2.237.3)', verdictOf((() => { const v = evalV(subOut, F({ subscription: { email: 'bob@example.com' } })); return v.usable && v.how === 'host-login'; })()));

console.log('── host-held ──');
check('held dir, identity unreported → host-held (unverified)', verdictOf((() => { const v = evalV(subOut, F({ hostSubs: [subOut.id] })); return v.usable && v.how === 'host-held' && !v.heldVerified; })()));
check('held dir, identity MATCHES → host-held (verified)', verdictOf((() => { const v = evalV(subOut, F({ hostSubs: [subOut.id], hostSubEmails: { [subOut.id]: 'Bob@Example.com' } })); return v.usable && v.how === 'host-held' && v.heldVerified; })()));
check('held dir, identity MISMATCH → refused loudly', verdictOf((() => { const v = evalV(subOut, F({ hostSubs: [subOut.id], hostSubEmails: { [subOut.id]: 'stranger@example.com' } })); return !v.usable && v.reason === 'held-identity-mismatch' && v.dirEmail === 'stranger@example.com'; })()));
check('HELD+LINKED both → held WINS (2.243.2 precedence: dir creds are deterministic, config email can be stale)', verdictOf((() => {
  const v = evalV(subOut, F({ subscription: { email: 'bob@example.com' }, hostSubs: [subOut.id] }));
  return v.usable && v.how === 'host-held' && v.held && v.linked;
})()));

// row B-9f45: the create hands the RAW record, whose address is only ever TYPED: an account signed in HERE with nothing typed had none, so
// another's sign-in in its folder there was not seen (shipping off) and the start ran on it. Its own sign-in's address decides, a typed one
// only where that names none
console.log('── the row\'s own sign-in names it ──');
{
  const signedIn = (name, email) => { const s = accounts.createSubscription({ name }); fs.writeFileSync(path.join(accounts.subDir(s.id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', refreshToken: 'ref', expiresAt: Date.now() + 3600e3 } })); fs.writeFileSync(path.join(accounts.subDir(s.id), '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email } })); return s; };
  const own = signedIn('Own', 'own@example.com'), typed = signedIn('Typed', 'really@example.com'); accounts.setEmail(typed.id, 'typed@example.com');
  const at = (a, email) => evalV(a, F({ hostSubs: [a.id], hostSubEmails: { [a.id]: email } }));
  check('(premise: the raw record of the first names no address)', !accounts.get(own.id).email);
  check('signed in here, nothing typed: another\'s sign-in in its folder there → refused loudly', verdictOf((() => { const v = at(own, 'stranger@example.com'); return !v.usable && v.reason === 'held-identity-mismatch' && v.dirEmail === 'stranger@example.com'; })()));
  check('…its own there → host-held (verified); the machine\'s own login of its address → host-login', verdictOf((() => { const v = at(own, 'OWN@example.com'), w = evalV(own, F({ subscription: { email: 'own@example.com' } })); return v.usable && v.how === 'host-held' && v.heldVerified && w.usable && w.how === 'host-login'; })()));
  check('another address typed for it: its sign-in\'s decides, as in the list (its own there → host-held; the typed one\'s → refused)', verdictOf((() => { const v = at(typed, 'really@example.com'), w = at(typed, 'typed@example.com'); return v.usable && v.how === 'host-held' && !w.usable && w.reason === 'held-identity-mismatch'; })()));
  // row B-a69b: «verified» says that BOTH sides name one address
  const nameless = signedIn('Nameless', null);
  check('signed in here by a login that names nobody: a named sign-in in its folder there is held, never «verified», and its address is handed out (the pages say it before a press); one of nobody\'s name there is not verified either, and names none; a verified one needs no word', verdictOf((() => { const v = at(nameless, 'stranger@example.com'), w = evalV(own, F({ hostSubs: [own.id] })), x = at(own, 'own@example.com'); return v.usable && v.how === 'host-held' && v.heldVerified === false && v.dirEmail === 'stranger@example.com' && w.usable && w.heldVerified === false && !('dirEmail' in w) && x.heldVerified === true && !('dirEmail' in x); })()));
  for (const x of [own, typed, nameless]) accounts.remove(x.id);
}

console.log('── not-on-this-host vs never-signed-in ──');
accounts.noteHostLogins('host-nov', [subOut.id]);
check('no login HERE but held elsewhere → not-on-this-host (+otherHosts)', verdictOf((() => {
  const v = evalV(subOut, F({ hostId: 'host-cw' }));
  return !v.usable && v.reason === 'not-on-this-host' && (v.otherHosts || []).includes('host-nov');
})()));
check('local pick of a host-only account → not-on-this-host', verdictOf((() => {
  const v = evalV(subOut, null);
  return !v.usable && v.reason === 'not-on-this-host';
})()));
check('evaluated ON the holding host itself w/o live dir → NOT listed as its own other-host', verdictOf((() => {
  const v = evalV(subOut, F({ hostId: 'host-nov' }));
  return !v.usable && !(v.otherHosts || []).includes('host-nov');
})()));

console.log('── long-lived token (oat, B-211a) ──');
// oat on the never-signed-in sub: valid token shape, encrypted at rest
const OAT = 'sk-ant-oat01-' + 'a'.repeat(60);
accounts.setOat(subOut.id, OAT);
check('oat stored encrypted (raw token never on disk)', !fs.readFileSync(path.join(tmp, 'accounts.json'), 'utf-8').includes(OAT));
check('getOat round-trips', accounts.getOat(subOut.id) === OAT);
check('list() exposes oat state', verdictOf((() => { const a = accounts.list().accounts.find((x) => x.id === subOut.id); return a.oat === true && a.oatDaysLeft > 360; })()));
check('bad token shape refused', verdictOf((() => { try { accounts.setOat(subOut.id, 'sk-ant-api03-nope'); return false; } catch { return true; } })()));
check('oat on an API-key account refused', verdictOf((() => { try { accounts.setOat(api.id, OAT); return false; } catch { return true; } })()));

check('oat-only sub local → usable via oat', verdictOf((() => { const v = evalV(subOut, null); return v.usable && v.how === 'oat'; })()));
check('oat-only sub on ssh host → usable via oat', verdictOf((() => { const v = evalV(subOut, F()); return v.usable && v.how === 'oat'; })()));
check('oat sub on DIAL host → usable via oat (no dial-no-ship)', verdictOf((() => { const v = evalV(subOut, F({ transport: 'dial' })); return v.usable && v.how === 'oat'; })()));
// row B-6631: a machine's own answer (GET /api/hosts/:id/accounts-status) is made from the ROWS of list(), which never carry the token: they say `oat`
{ const row = accounts.list().accounts.find((x) => x.id === subOut.id), same = (f, t) => JSON.stringify(accounts.evaluateOnHost(t(row), f, {})) === JSON.stringify(evalV(subOut, f)), at = [null, F(), F({ transport: 'dial' })];
  check('a row of the list is judged as its record is, here, over ssh and on a paired machine (premise: the row carries no token)', !row.oatEnc && row.oat === true && at.every((f) => same(f, (r) => r)));
  check('RED CONTROL: a row that does not say so reads as one that nothing signs in there', !same(F({ transport: 'dial' }), ({ oat, ...r }) => r)); }
check('host-held still beats oat', verdictOf((() => { const v = evalV(subOut, F({ hostSubs: [subOut.id], hostSubEmails: { [subOut.id]: 'bob@example.com' } })); return v.usable && v.how === 'host-held'; })()));
check('linked still beats oat', verdictOf((() => { const v = evalV(subOut, F({ subscription: { email: 'bob@example.com' } })); return v.usable && v.how === 'host-login'; })()));

// resolveForSpawn shapes
check('oat-only local spawn → env token, no dir', verdictOf((() => { const r = accounts.resolveForSpawn(subOut.id, 'claude'); return r.oatOnly && r.localEnv.CLAUDE_CODE_OAUTH_TOKEN === OAT && !r.localEnv.CLAUDE_SECURESTORAGE_CONFIG_DIR; })()));
check('oat-only spawn carries the secret channel', verdictOf((() => { const r = accounts.resolveForSpawn(subOut.id, 'claude'); return r.secret?.var === 'CLAUDE_CODE_OAUTH_TOKEN' && r.secret.value === OAT; })()));
accounts.setOat(subIn.id, OAT);
check('logged-in + oat: local spawn keeps the DIR (hot-swap intact)', verdictOf((() => { const r = accounts.resolveForSpawn(subIn.id, 'claude'); return !!r.localEnv.CLAUDE_SECURESTORAGE_CONFIG_DIR && !r.localEnv.CLAUDE_CODE_OAUTH_TOKEN; })()));
check('logged-in + oat: remote secret channel present', verdictOf((() => { const r = accounts.resolveForSpawn(subIn.id, 'claude'); return r.secret?.var === 'CLAUDE_CODE_OAUTH_TOKEN'; })()));
accounts.clearOat(subIn.id);
check('clearOat restores the plain-subscription shape', verdictOf((() => { const r = accounts.resolveForSpawn(subIn.id, 'claude'); return r.secret === null; })()));
// expired oat: verdict NOT usable with its own honest reason (review fix —
// a usable verdict made the switcher kill-then-fail, and a default account
// silently flipped billing to the host login the day the token expired)
accounts.setOat(subOut.id, OAT);
accounts.get(subOut.id).oatMintedAt = Date.now() - 366 * 86400000;
check('EXPIRED oat verdict → not usable, reason oat-expired (local)', verdictOf((() => { const v = evalV(subOut, null); return !v.usable && v.reason === 'oat-expired'; })()));
check('EXPIRED oat verdict → oat-expired on a host too', verdictOf((() => { const v = evalV(subOut, F()); return !v.usable && v.reason === 'oat-expired'; })()));
check('EXPIRED oat-only spawn refuses with re-mint guidance', verdictOf((() => { try { accounts.resolveForSpawn(subOut.id, 'claude'); return false; } catch (e) { return /re-mint/.test(e.message); } })()));
check('expired oat drops the secret for a logged-in account', verdictOf((() => { accounts.get(subIn.id).oatEnc = accounts.get(subOut.id).oatEnc; accounts.get(subIn.id).oatMintedAt = Date.now() - 366 * 86400000; const r = accounts.resolveForSpawn(subIn.id, 'claude'); delete accounts.get(subIn.id).oatEnc; return r.secret === null; })()));
check('clearOat removes verdict usability', verdictOf((() => { accounts.clearOat(subOut.id); const v = evalV(subOut, F()); return !v.usable; })()));

// ── macOS local-only rung (PR #23): a Darwin-platform manager marks
// Claude subscriptions Keychain-backed — the SHIP rung is forbidden (the file
// fallback forks the rotating refresh token), but held/linked stay usable.
console.log('── macOS local-only (PR #23) ──');
{
  const { AccountManager: AM } = await import('../src/accounts.js');
  const mac = new AM({ dataDir: tmp + '/mac', platform: 'darwin' });
  const ms = mac.createSubscription({ name: 'MacSub' });
  fs.writeFileSync(path.join(mac.subDir(ms.id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok', expiresAt: Date.now() + 3600e3 } }));
  mac.setEmail(ms.id, 'mac@example.com');
  const mF = (over = {}) => ({ subscription: { email: 'machine@example.com' }, codex: { email: '' }, hostSubs: [], hostSubEmails: {}, transport: 'ssh', ...over });
  const mv = (facts, opts) => mac.evaluateOnHost(mac.get(ms.id), facts, opts || {});
  check('darwin sub is localOnly in list()', mac.list().accounts.find((x) => x.id === ms.id)?.localOnly === true);
  check('darwin sub + allowShip → BLOCKED reason local-only-mac', verdictOf((() => { const v = mv(mF(), { allowShip: true }); return !v.usable && v.reason === 'local-only-mac'; })()));
  check('darwin sub, ship off → reason local-only-mac (not ship-disabled)', verdictOf((() => { const v = mv(mF()); return !v.usable && v.reason === 'local-only-mac'; })()));
  check('darwin sub HELD on host stays usable (host-held)', verdictOf((() => { const v = mv(mF({ hostSubs: [ms.id], hostSubEmails: { [ms.id]: 'mac@example.com' } })); return v.usable && v.how === 'host-held'; })()));
  check('darwin sub LINKED to host login stays usable (host-login)', verdictOf((() => { const v = mv(mF({ subscription: { email: 'mac@example.com' } })); return v.usable && v.how === 'host-login'; })()));
  check('darwin sub local spawn unaffected', verdictOf((() => { const v = mv(null); return v.usable && v.how === 'local-env'; })()));
  check('resolveForSpawn marks remoteCreds non-shippable', mac.resolveForSpawn(ms.id, 'claude').remoteCreds?.shippable === false);
  check('linux manager (this one) marks nothing localOnly', verdictOf(accounts.list().accounts.every((x) => !x.localOnly)));
}

// ── THE POOL VERDICT NAMES EVERY MEMBER (lane pool-silent-members R2, inc-mvsjhna7 12:56:40 PT) ──
// The incident's roster: 14 members, 6 with a live login (the current one soft-spent on 5h, 3 out of quota, 2 under the
// 15 % reserve floor), 6 living on a long-lived token whose file the 2.1.312 update took away (the CLI unmeasured), 2 with
// wiped logins. 90c995a3's notice could name only what reached the decision — the 2 under the floor — and said «every
// other member is held back by your spending limits» while 3 were simply out of quota. THE CENSUS: every member the
// roster lists is named in the notice (a miss is RED by name), and the verdict puts each other member in exactly one bucket.
console.log('── the pool verdict names every member of its roster (R2) ──');
{
  const APA = require('../src/account-pool-auto.js');
  const { decidePoolSwitch, poolBlockedNotice } = APA;
  const FX = JSON.parse(fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'fixtures', 'oat-in-file.json'), 'utf-8'));
  const upTo308 = versionsBefore(FX.versions, '2.1.312'); // B-5e52: the fixture before 2.1.312 was measured
  const dirR = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-verdicts-roster-'));
  const fxF = path.join(dirR, 'fx-to-2.1.308.json'); fs.writeFileSync(fxF, JSON.stringify({ versions: upTo308 }));
  const am = new AM({ dataDir: dirR, onChange: () => {}, oatFixture: fxF });
  const SH = { scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' };
  const live = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'tok-' + id, refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 20 * 864e5, ...SH } }), { mode: 0o600 });
  const wiped = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: '', refreshToken: '', expiresAt: 0, refreshTokenExpiresAt: Date.now() - 864e5, ...SH } }), { mode: 0o600 });
  const id = {};
  for (let i = 1; i <= 14; i++) id[i] = am.createSubscription({ name: `acct-${i}` }).id;
  for (let i = 1; i <= 6; i++) live(id[i]);
  for (let i = 7; i <= 12; i++) am.setOat(id[i], ['sk', '-ant-oat01-'].join('') + 'ROSTERfake_' + String.fromCharCode(96 + i).repeat(40)); // a token, NO file in the folder
  wiped(id[13]); wiped(id[14]);
  am.noteCliVersion('2.1.312 (Claude Code)'); // the box's CLI — this fixture never measured it
  await am.oatFileSettled();
  const P = am.createPool({ name: 'All' }).id;
  const nowSec = Math.floor(Date.now() / 1000), H = 3600, D = 86400;
  const c = (u5, u7, extra = {}) => ({ fetchedAt: Date.now(), fiveHour: { utilization: u5, resetsAt: nowSec + 2 * H }, sevenDay: { utilization: u7, resetsAt: nowSec + 3 * D }, scopedWeekly: [], ...extra });
  const caches = {
    [id[1]]: c(0.92, 0.42),                       // the CURRENT member: 5h nearly spent on a hot pool
    [id[2]]: c(0.10, 0.97), [id[3]]: c(0.10, 0.97), // under the 15 % reserve floor (3 % weekly)
    [id[4]]: c(0.97, 0.40), [id[5]]: c(1, 0.36),    // out of quota on 5h
    [id[6]]: c(0.20, 0.30, { scopedWeekly: [{ name: 'Fable', utilization: 0.99, resetsAt: nowSec + 2 * D }] }), // out of quota on its model cap
  };
  const members = am.poolMembers(P);
  const roster = typeof am.poolRoster === 'function' ? am.poolRoster(P) : am.poolMembership(P).map((x) => ({ id: x, name: am.get(x).name }));
  const d = decidePoolSwitch({ currentId: id[1], members, roster, readCache: (x) => caches[x] || null, nowSec, hot: true, proactive: true, reserveFloorPct: 15, readLogin: (x) => am.loginStateOf(x, Date.now(), { slot: true }), explain: true });
  const txt = poolBlockedNotice(d, { poolName: 'All', currentName: 'acct-1' });
  check(`(the incident's shape: the candidate list holds the 6 live logins of 14 — ${members.length} — and the decision is blocked: ${d && d.reason})`, members.length === 6 && roster.length === 14 && !!d && d.to === null);
  // (acceptance r2) THE NOTICE IS BOUNDED: its TEXT names the current member and the first 3 of each bucket and COUNTS the
  // rest («and N more», «6 accounts: …»); its DETAIL (poolBlockedDetail — journaled beside the notice) has ONE line per member
  const detail = typeof APA.poolBlockedDetail === 'function' ? APA.poolBlockedDetail(d, { currentName: 'acct-1' }) : [];
  const lined = roster.filter((r) => detail.some((l) => l.startsWith(r.name + ': ') || l.startsWith(r.name + ' (current): ')));
  const missing = roster.filter((r) => !lined.includes(r)).map((r) => r.name);
  check(`CENSUS: every member of the roster has its OWN line in the notice's detail — ${lined.length} of 14 (${detail.length} lines, the current member first)${missing.length ? `; missing: ${missing.join(', ')}` : ''}`, lined.length === 14 && detail.length === 14 && verdictOf(/^acct-1 \(current\): /.test(detail[0] || '')));
  const shownN = roster.filter((r) => new RegExp(`\\b${r.name}\\b`).test(txt)).length;
  const countedN = [...txt.matchAll(/ and (\d+) more/g)].reduce((a, m) => a + Number(m[1]), 0);
  check(`CENSUS: the notice's TEXT names or counts every member — ${shownN} named + ${countedN} counted («and N more») of 14 — never one silent`, shownN + countedN === 14);
  const named = typeof APA.namedMembersOf === 'function' ? APA.namedMembersOf(d) : [];
  const others = roster.filter((r) => r.id !== id[1]).map((r) => r.id);
  const twice = named.filter((x, i) => named.indexOf(x) !== i);
  check(`CENSUS: the verdict puts every OTHER member in exactly ONE named bucket (${new Set(named).size} of ${others.length}${twice.length ? `; twice: ${twice.map((x) => am.get(x).name).join(', ')}` : ''})`, gateOf(others.every((x) => named.includes(x))) && !twice.length && verdictOf(named.every((x) => others.includes(x))));
  check('…out of quota is a NAMED list with the spent bucket and its reset — «acct-4 (5h 3% until …)», «acct-5 (5h 0% until …)», «acct-6 (Fable 1% until …)» — never a count', verdictOf(/Out of quota: acct-4 \(5h 3% until \d\d:\d\d:\d\dZ\), acct-5 \(5h 0% until \d\d:\d\d:\d\dZ\), acct-6 \(Fable 1% until \d\d:\d\d:\d\dZ\)\./.test(txt)));
  // (acceptance r3: a reason said for MANY speaks of THEIR folders — «14 accounts: … in ITS folder» was the claim's wording nit)
  check('…the members the pool cannot place are named WITH the store\'s reason, ONE clause per reason with its count — «6 accounts: no credential file in their folders, and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places them (acct-7, acct-8, acct-9 and 3 more); 2 accounts: signed out (their logins were wiped) — re-login (acct-13, acct-14)»', verdictOf(/The pool cannot place: 6 accounts: no credential file in their folders, and Claude Code 2\.1\.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places them \(acct-7, acct-8, acct-9 and 3 more\); 2 accounts: signed out \(their logins were wiped\) — re-login \(acct-13, acct-14\)\./.test(txt)));
  check('…and the detail names each with its own reason — «acct-12: the pool cannot place it — no credential file in its folder , and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — …», «acct-5: out of quota — 5h 0% until …»', gateOf(detail.includes('acct-12: the pool cannot place it — no credential file in its folder, and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places it')) && verdictOf(detail.some((l) => /^acct-5: out of quota — 5h 0% until \d\d:\d\d:\d\dZ$/.test(l))));
  check('…«held back by your spending limits» is NOT said: three others are out of quota (barsOnly reads every OTHER member)', !/held back by your spending limits/.test(txt) && verdictOf(/Held back by the 15% reserve floor: acct-2 \(3% weekly\), acct-3 \(3% weekly\)\./.test(txt)));
  // the positive control: when every other member really IS held by a bar, the sentence is true and is said
  const onlyBars = decidePoolSwitch({ currentId: id[1], members: members.filter((m) => [id[1], id[2], id[3]].includes(m.id)), roster: roster.filter((r) => [id[1], id[2], id[3]].includes(r.id)), readCache: (x) => caches[x] || null, nowSec, hot: true, proactive: true, reserveFloorPct: 15, readLogin: (x) => am.loginStateOf(x, Date.now(), { slot: true }), explain: true });
  check('CONTROL: a roster whose every other member sits under the reserve floor still reads «every other member is held back by your spending limits»', verdictOf(/every other member is held back by your spending limits/.test(poolBlockedNotice(onlyBars, { poolName: 'All', currentName: 'acct-1' }))));
  if (fail) console.log('    notice: ' + txt);
  fs.rmSync(dirR, { recursive: true, force: true });
  // (acceptance r2, claim 1 (a)) A 40-MEMBER ROSTER — 19 candidates every one spent, 14 on a token the unmeasured CLI cannot
  // be handed, 7 wiped: 9d53db09 said it in ONE 2 694-char toast, the same clause 14×, no «and N more», no detail
  const m40 = [], r40 = [], c40 = {};
  for (let i = 1; i <= 40; i++) {
    const mid = 'm' + i, name = 'acct-' + i;
    if (i <= 19) { m40.push({ id: mid, name }); r40.push({ id: mid, name, placeable: true }); c40[mid] = { fetchedAt: Date.now(), fiveHour: { utilization: 0.99, resetsAt: nowSec + H + i * 60 }, sevenDay: { utilization: 0.5, resetsAt: nowSec + 3 * D } }; }
    else if (i <= 33) r40.push({ id: mid, name, placeable: false, why: { code: 'cli-unmeasured', cli: '2.1.312', file: false } });
    else r40.push({ id: mid, name, placeable: false, why: { code: 'logged-out' } });
  }
  const notice40 = (A) => { const d40 = A.decidePoolSwitch({ currentId: 'm1', members: m40, readCache: (x) => c40[x] || null, nowSec, roster: () => r40, explain: true }); return { d40, t40: A.poolBlockedNotice(d40, { poolName: 'All', currentName: 'acct-1' }), l40: typeof A.poolBlockedDetail === 'function' ? A.poolBlockedDetail(d40, { currentName: 'acct-1' }) : [] }; };
  const { d40, t40, l40 } = notice40(APA);
  const sh40 = r40.filter((r) => new RegExp(`\\b${r.name}\\b`).test(t40)).length, ct40 = [...t40.matchAll(/ and (\d+) more/g)].reduce((a, m) => a + Number(m[1]), 0);
  check(`BOUNDED: a 40-member roster's toast is ${t40.length} chars (≤ 700) — the current member and the first 3 of each bucket, the rest counted (${sh40} named + ${ct40} counted = 40)`, t40.length <= 700 && sh40 + ct40 === 40 && APA.namedMembersOf(d40).length === 39);
  check('BOUNDED: …the clause shared by 14 members is said ONCE with its count — «14 accounts: no credential file in their folders , and Claude Code 2.1.312 is not in this VibeSpace\'s records yet — … (acct-20, acct-21, acct-22 and 11 more)»', (t40.match(/no credential file in (its|their) folders?/g) || []).length === 1 && gateOf(/14 accounts: no credential file in their folders, and Claude Code 2\.1\.312 is not in this VibeSpace\'s records yet — re-login, or a VibeSpace update places them \(acct-20, acct-21, acct-22 and 11 more\)/.test(t40)) && verdictOf(/Out of quota: acct-2 \(5h 1% until [^)]*\), acct-3 \([^)]*\), acct-4 \([^)]*\) and 15 more\./.test(t40)));
  check('BOUNDED: …and the detail carries the WHOLE roster, one line per member (40 — the current member first)', l40.length === 40 && gateOf(/^acct-1 \(current\): /.test(l40[0])) && verdictOf(r40.every((r) => l40.some((l) => l.startsWith(r.name + ': ') || l.startsWith(r.name + ' (current): ')))));
  {
    const Module = require('node:module'), file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'src', 'account-pool-auto.js');
    const src = fs.readFileSync(file, 'utf8'), cut = 'const NOTICE_NAMES_MAX = 3;';
    const mm = src.includes(cut) ? (() => { const m = new Module(file, null); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(src.replace(cut, 'const NOTICE_NAMES_MAX = 1e6;'), file); return m.exports; })() : null;
    const r = mm ? notice40(mm) : null;
    check(`RED CONTROL: the same 40 with the bound taken out (NOTICE_NAMES_MAX unbounded) is a ${r ? r.t40.length : '?'}-char toast — the bound is what keeps it short`, !!r && r.t40.length > 1000);
  }
}

console.log(fail ? `${fail} FAILED (${pass} passed)` : `ALL PASS (${pass})`);
fs.rmSync(tmp, { recursive: true, force: true });
process.exit(fail ? 1 : 0);
