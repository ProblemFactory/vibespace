// THE REAL ACCOUNTS STORE IN LIVES OF ITS OWN (B-574d family (4), lane lg-store-writes; split out of test-accounts-landing at 主开发 r18363): each life is the real AccountManager over a scratch folder of made-up
// rows, with a store writer whose thread is a stand-in (scripts/fixtures/store-stand-writer.cjs) that holds a write until it is let go, or fails it. Used by test-accounts-landing (the landing itself),
// test-accounts-leaving (an account on its way: removed, its token taken away) and test-accounts-foreign-signin (a sign-in that is not known to be the row's own). No suite of its own.
//   livesOf(tag)       → the folder, the store, its red copies, `life()`, the waits on a fact, and the real doors
//   poolsOf(kit)       → `poolOf`: a pool of a member with a sign-in of its own and one on a long-lived token alone
//   signInsOf(kit)     → «sign in again» by the real road and the real judge: the press, the CLI's two files, the helper's word, the page's polls
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('../..', import.meta.url).pathname);
const SW = require(path.join(REPO, 'src/store-writer.js'));
export const F0 = 'accounts.json';
export function livesOf(tag) {
  const ROOT = scratch(tag);
  process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } });
  fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true });
  const quiet = { log() { }, warn() { }, error() { } };
  const hush = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };
  const turn = () => new Promise((r) => setImmediate(r)), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /** a fact waited for (bounded at 10 s: a fact that never comes is a red, never a hang) */
  const until = async (f) => { for (let i = 0; i < 2000; i++) { if (f()) return true; await sleep(5); } return false; };
  const KEY = (c) => ['sk', 'ant', 'api03', c.repeat(80)].join('-'), OAT = (c) => ['sk', 'ant', 'oat01', c.repeat(40)].join('-');   // their shapes, built at runtime
  const MUT = mutantCopies(tag, REPO);
  const SRC = fs.readFileSync(path.join(REPO, 'src/accounts.js'), 'utf8');
  const mutant = (tag, ...cuts) => MUT.load('src/accounts.js', cuts.reduce((t, [from, to]) => anchored(t, from, to, tag), SRC), tag).AccountManager;
  const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
  const AURSRC = 'src/server/account-usage-routes.js', AUR = require(path.join(REPO, AURSRC));
  const ROUTES = fs.readFileSync(path.join(REPO, AURSRC), 'utf8');
  const lives = [];
  let n = 0;
  /** one life of the store: its own folder, its own writer, its own stand-in thread */
  function life(AM = AccountManager, o = {}) {
    const d = path.join(ROOT, 'life-' + (++n)), S = require(path.join(REPO, 'scripts/fixtures/store-stand-writer.cjs')).make(path.join(d, 'stand'));
    const W = SW.create({ log: quiet, workerPath: S.path, durableMs: 8000, ...o }), data = path.join(d, 'data'); fs.mkdirSync(data, { recursive: true });
    lives.push(W);
    // a short `durableMs` is for a storage that refuses or holds. A healthy one has its eight seconds: at a load of 65 to 83 the 300 ms were not enough to set a scene up (three runs of 2026-12-28 and 29)
    const asked = W.durable; let hard = false; W.durable = (f, q = {}) => asked(f, { timeoutMs: hard && o.durableMs ? o.durableMs : 8000, ...q });
    for (const [k, on] of [['failOn', (f, v) => !!v], ['holdUntil', () => true], ['hold', () => true], ['unhold', () => false]]) { const was = S[k]; S[k] = (...a) => { hard = on(...a); return was(...a); }; }
    const am = hush(() => new AM({ dataDir: data, storeWriter: W }));
    const file = () => { try { return fs.readFileSync(path.join(data, F0), 'utf8'); } catch { return ''; } };
    return { d, S, W, am, file, row: (id) => { try { return JSON.parse(file()).accounts.find((a) => a.id === id) || null; } catch { return null; } }, mem: () => JSON.stringify(am._state) };
  }
  /** the list is on the disk now, whatever the writer waits for (a store whose write failed tries by itself after a second at the earliest) */
  const settle = (L) => { const { left } = L.W.flushSync([path.join(L.d, 'data', F0)], { waitedBy: 'a suite of the accounts' }) || {}; if (left && left.length) throw new Error(`the harness: accounts.json did not land (${left[0].why})`); };
  /** the thread has the write in its hand and stands (a fact, never a pause) */
  const held = (L) => until(() => L.S.applied(F0).length > 0);
  /** a sign-in of its own in a member's folder, as the program leaves it */
  const signIn = (am, id, email = null) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-' + id, refreshToken: 'r', expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 29 * 864e5, subscriptionType: 'max', ...(email ? { email } : {}) } }), { mode: 0o600 });
  /** the door of the module as the hub makes it: the /api/accounts middleware first, then the route */
  function doorOf(am, method, route, { mod = AUR, live = new Set(), hosts = null } = {}) {
    let mw = null, fn = null;
    const app = new Proxy({}, { get: (t, k) => (...a) => { if (k === 'use' && a[0] === '/api/accounts' && !mw) mw = a[1]; else if (k === method && a[0] === route) fn = a[a.length - 1]; } });
    try { hush(() => mod.create({ app, rootDir: path.join(ROOT, 'none'), HOST: '127.0.0.1', CLAUDE_CMD: 'claude', NODE_CMD: 'node', CLAUDE_SUBSCRIPTION_LOGIN_HELPER: path.join(ROOT, 'none', 'helper.js'), activeSessions: new Map(), auth: { enabled: false }, engine: { clearSealedOrders: () => { } }, serverSetting: () => null, recordUsageAttribution: () => { }, liveAccountIdSet: () => live, buildClaudeSubscriptionLoginCommand: () => 'claude auth login', getAccounts: () => am, getHosts: () => hosts, getMounts: () => null, getTelemetry: () => null, getUsageHistory: () => null })); } catch { }
    return (req) => { const res = { statusCode: 200, sent: null, status(c) { this.statusCode = c; return this; }, json(b) { this.sent = b; return this; }, setHeader() { }, getHeader() { } }; hush(() => mw({ method: method.toUpperCase(), path: route }, res, () => fn({ params: {}, query: {}, body: {}, headers: {}, ...req }, res))); return res; };
  }
  /** how often the store was handed an act (a door that reads something first hands it over some turns after the press) */
  const counted = (am) => { const c = { n: 0 }, l0 = am.landed; am.landed = (...a) => { c.n++; return l0.apply(am, a); }; return c; };
  return { REPO, ROOT, F0, KEY, OAT, MUT, SRC, mutant, AccountManager, AURSRC, AUR, ROUTES, hush, turn, sleep, until, life, lives, settle, held, signIn, doorOf, counted, stop: () => { for (const W of lives) { try { W.stop(); } catch { } } } };
}

/** a pool of a member with a sign-in of its own and one on a long-lived token alone: our file for that token stands in the member's folder */
export const poolsOf = ({ life, hush, signIn, OAT, AccountManager }) => {
  const poolOf = async (AM, { mismatch = false } = {}, o = {}) => {
    const L = life(AM, o), am = L.am; am.oatFileCaps = () => ({ known: true, ok: true, cli: '2.1.296' });
    const w = hush(() => { const own = am.createSubscription({ name: 'Own sign-in' }).id, id = am.createSubscription({ name: 'On a token' }).id; signIn(am, own); am.get(id).oatShape = { scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' }; am.setOat(id, OAT('k')); return { own, id }; });
    await hush(() => am.oatFileSettled(w.id)); hush(() => { w.pool = am.createPool({ name: 'Pool', members: [w.own, w.id] }).id; if (mismatch) am.setOatCheck(w.id, { state: 'mismatch', since: Date.now() }); });
    await am.persisted(); L.S.clearApplied(F0);
    const file = path.join(am.subDir(w.id), '.credentials.json');
    const start = (id) => { try { const r = hush(() => am.resolveForSpawn(id, 'claude')); return r ? 'started' : 'none'; } catch (e) { return e.code || e.message.slice(0, 40); } };
    return { L, am, ...w, start, sees: () => ({ offered: am.poolMembers(w.pool).some((m) => m.id === w.id), member: am.isPoolMember(w.pool, w.id), why: (am._unplaceableWhy('claude', w.id) || {}).code || null, start: start(w.id), file: fs.existsSync(file) }) };
  };
  return { poolOf };
};

/** A SIGN-IN MADE ON A ROW, by the real road and the real judge */
export const signInsOf = ({ hush, settle, F0 }, { poolOf }) => {
  let session = 0; const PERSON = 'mine@example.com', OTHER = 'other@example.com';
  const live = (dir, email) => { const rte = Date.now() + 29 * 864e5 + (++session); fs.writeFileSync(path.join(dir, '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'made-up-' + session, refreshToken: 'r-' + session, expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: rte, scopes: ['user:inference', 'user:profile'], subscriptionType: 'max' } }), { mode: 0o600 });
    fs.writeFileSync(path.join(dir, '.claude.json'), JSON.stringify({ oauthAccount: { emailAddress: email, accountUuid: 'p-' + email.split('@')[0], organizationUuid: 'org-' + email.split('@')[0], organizationName: 'Org' } })); };
  const wrong = async (AM, o = {}) => { const x = await poolOf(AM, {}, o), { am, id } = x, dir = am.subDir(id); await hush(() => am.landed(am.clearingOat(id))); await hush(() => am.oatFileSettled(id)); live(dir, PERSON); hush(() => am.finalizeSubscription(id));
    x.word = (state, attempt) => fs.writeFileSync(path.join(dir, '.vibespace-login-status.json'), JSON.stringify({ version: 1, state, attempt, updatedAt: Date.now() }));
    x.press = async (as) => { const b = await hush(() => am.landed(am.beginningRelogin(id))); if (as) { live(dir, as); x.word('success', b.attempt); } return b.attempt; };
    x.poll = () => hush(() => am.landed(am.resolvingRelogin(id))).then((v) => v.outcome, (e) => e.code); x.who = () => { try { return JSON.parse(fs.readFileSync(path.join(dir, '.claude.json'), 'utf8')).oauthAccount.emailAddress; } catch { return null; } };
    x.before = x.sees(); x.first = await x.press(OTHER); await am.persisted(); x.L.S.clearApplied(F0); return x; };
  const refused = async (AM) => { const x = await wrong(AM, { durableMs: 300 }); x.L.S.failOn(F0, true); const outcome = await x.poll(); return Object.assign(x, { outcome, after: x.sees() }); }, mends = (x) => { x.L.S.failOn(F0, false); settle(x.L); };
  const HOW = { atOnce: async () => { }, later: async (x) => { x.am._reloginBefore.get(x.id).at = 0; }, cancelled: async (x) => { x.word('error', await x.press(null)); } };   // the press at once; more than half an hour later; after one that was broken off
  return { PERSON, OTHER, live, wrong, refused, mends, HOW };
};
