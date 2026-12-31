#!/usr/bin/env node
// B-f276's remainder (lane bl-windows, 主开发 r1694 / r1702) — THE MONEY STORE OF THE ROW: data/reset-credit-tries.json under THE STORE READ.
// The release read a FAILED read of the reset-credit attempts as «no attempts»: an attempt that may have gone out before the
// restart was forgotten (its floor with it), the next press minted a second key and its persist WROTE OVER the healthy file.
// Now a read that failed is HELD:
//   ① a failed read at the start, then a press: refused BY NAME (`attempts_unread`, the POST 409, no verb to codex), the healthy
//     file untouched byte for byte, ONE For-you item that says it heals by itself. The file is read again AT THE NEXT PRESS (and at
//     the pool's own pass — never a timer of its own): a read again that fails too keeps the hold; the next answers — the attempt
//     that went out is back (unknown, charged) and THE FLOOR HOLDS (the next press must read the account first), the item resolved.
//     RED CONTROL: the release's shape — the press is free, a second key is minted and the file is written over.
//   ② bytes that do not parse and CANNOT be set aside (the rename refused): their only copy — held, never written over.
//     RED CONTROL: a failed set-aside starts empty.
//   ③ the refusal has its own sentence in the dialog's table — «until the file can be read», and the file and its access (r2413 (3)).
//   line 429's follow (round w4lak1ba3, 主开发 r2413), each with its red control:
//   ④ THE AUTOMATIC RUNG while held: no verb, no attempt minted, the wall card names the true reason (its code on the card) — the
//     writer's own guard is the ONLY door on that road (the rung never asks the preview). ⑤ the HELPER's writer's guard.
//   ⑥ torn bytes found by a READ AGAIN are set aside OFF the loop (never a sync rename after the start). ⑦ a set-aside that FAILED
//     is tried again by a press alone, never the pool's own pass. ⑧ a read again that never settles: past the bound the next press
//     may read (still held), never more than two at once, the pool's pass never. ⑨ words: a cause that does not pass.
//   THE HOTFIX after .416 (主开发 r2899) and its follow (r2973), the answers PLACED, each with its red control: H1 a «not there» right
//   after a failed read is read once more; H2 only two in a row lift; H3 a file that appeared after «not there» refuses the press
//   BEFORE anything is sent (the sends counted, the file's record already charged); H4 a read that keeps an attempt of this life
//   writes it at once and the merge keeps every record (a restart reads them back); H5 the helper road's look; H6 nothing is sent
//   after a save that did not land (the save only creates: a hard link). r3154's small: H7 a save that FAILS — the rung names it and
//   tries once a limit event, the dialog's own line; H8 the helper road's back-out; H9 the copy synced and removed on every road.
//   THE HUB STANDS INSIDE A PRESS'S OWN SAVE (2026-12-22, 主开发 r15672): at the product's own 90 s, the hub's clock in hand. ⑭ two presses,
//   a save that stood 200 s: one verb, one key; ⑮ the spend hold covers the wait and the last listen; ⑯ the end of the wait and a «sent»
//   after it; ⑰ a save that fails over an earlier open attempt; ⑱ a revived read-first press whose save fails. Each with its red control.
//   THE GO, AND THE SILENCE AFTER IT (2026-12-22, 主开发 r15736): ⑲ silence after the go is «it may have been spent» — ten minutes, then a reading —
//   on three carriers; ⑳ the automatic rung in a pool: one credit held, no conversation; ㉑ a restart in between, on the file; ㉒ the attempts behind
//   the newest record; ㉓ no go to a closed attempt; ㉔ the carrier's later word; ㉕ a go not saved, not handed over; ㉖ the conversation ended
//   ITS CURE (2026-12-23, 主开发 r15968): the automatic rung's silence told (⑳); a read that fails after «never sent» (㉓); «landed» taken back, a late
//   «nobody answered», the wrapper's file for a day (㉔); a failed read's go not saved, a verb not handed over, the read pushed again (㉕–㉕c); ㉗ two
//   account records that share one sign-in: one credit store, one chain of attempts
//   THE WRAPPER ASKS AFTER A FAILED READ TOO (2026-12-23, 主开发 r15989): its yes and the silence after it (⑲), a closed attempt (㉓), a yes not saved (㉕);
//   ㉕c the yes is given once; ㉘ the verb unread, «never sent», a second press: one yes; ㉙ the hub away: nothing sent, told to the next page and in the dialog;
//   ㉚ (round 563) a restart between two presses: the first wrapper wakes after the second press went out, by either account record: one yes
//   ㉛ (r16210) a restart, then the limit resets by itself: the wrapper wakes past it and its read fails: no yes
// In-process: the real engine over a scratch data/, a stub conversation whose wrapper takes the verb (nothing reaches a vendor).
import fs from 'node:fs';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createRequire } from 'node:module';
import './scratch.mjs';   // §113's order (主开发 r1845): the first import after node's own
import { landAtOnce } from './lib/ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of this suite were asked once already
import { mutantCopies } from './mutant-copy.mjs';
import { scratchDir, anchored } from './scratch.mjs';
import { checker } from './lib/check.mjs';

const require = createRequire(import.meta.url);
const { waitEverySave } = require('./lib/accounts-landed.cjs');   // B-574d unit 1 (a): accounts.json is the store writer's — each save waited for (the suite's thread)
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const ROOT = scratchDir('rct-held');
// a new codex account is seeded from the shared folder CODEX_HOME names: this suite's own, for the whole run. It was set for one part of a world and then put back where it had never been set, which writes the WORD
// «undefined»; the second account of a world was made behind that, and its folder «undefined» stood in the checkout (12-27: eleven slow suites beside it refused, their tree was dirty)
const SHARED = path.join(ROOT, 'shared-codex'), STRAY = path.resolve('undefined'), strayBefore = fs.existsSync(STRAY); process.env.CODEX_HOME = SHARED;
const { ok, report } = checker();
const quietly = async (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return await fn(); } finally { console.log = l; console.warn = w; } };
const quiet = (fn) => { const l = console.log, w = console.warn; console.log = () => { }; console.warn = () => { }; try { return fn(); } finally { console.log = l; console.warn = w; } };

const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
waitEverySave(AccountManager);
const engMod = require(path.join(REPO, 'src/server/usage-pool-engine.js'));
const { registerResetCreditRoutes } = require(path.join(REPO, 'src/routes/reset-credit.js'));
const RC = require(path.join(REPO, 'src/reset-credit.js'));
const OF = require(path.join(REPO, 'src/server/owner-facts.js'));
const ESRC = fs.readFileSync(path.join(REPO, 'src/server/usage-pool-engine.js'), 'utf8');
const MUT = mutantCopies('rct-held', REPO);

let wn = 0;
/** one world: a codex account, the real engine over its data/, the reset-credit routes; `session` = a conversation on that account whose
 *  (stub) wrapper advertises the keyed verb — the carrier a press goes through (its verbs are collected, nothing is sent anywhere) */
function world({ engine = engMod, root: root0 = null, todos = null, session = false, mode = 'off', warm = false, cards = null, helper = null, hour = 100, readsFirst = true, pool = false, arms = null, keyed = true, twin = 0, page = null } = {}) {   // `page` (r15989): the page of a person — {open, wss}; while it is not open a notice reaches nobody (0, as the hub's own says)
  const root = root0 || path.join(ROOT, `w${++wn}`);
  fs.mkdirSync(path.join(root, 'data'), { recursive: true });
  const wam = new AccountManager({ dataDir: path.join(root, 'data') });
  const A = root0 ? wam.list().accounts.find((a) => a.name === 'Cx Held').id : wam.createCodexSubscription({ name: 'Cx Held' }).id;
  // `twin` (r15968 (f)): a SECOND account record signed in as the same person — one credit store at the vendor; its number = the window's reset both state
  // `pool`: two members with a login each (two identities), the pool on the first; the conversations cx1 and cx2 hold it
  let P = null, B = null;
  if (pool) {
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const login = (id, n) => fs.writeFileSync(path.join(wam.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: 'tok-' + n, id_token: `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ email: n + '@example.com', 'https://api.openai.com/auth': { chatgpt_plan_type: 'plus', chatgpt_account_id: 'acct-' + n } })}.sig` } }));
    B = wam.createCodexSubscription({ name: 'Cx Beta' }).id; login(A, 'held'); login(B, 'beta');
    wam.createPool({ name: 'Cx Pool', backend: 'codex' });
    P = wam.list().accounts.find((a) => a.type === 'pooled').id; wam.setPoolTarget(P, A); wam.updatePool(P, { auto: true });
  }
  const cacheDir = path.join(root, 'data', 'usage-cache'); fs.mkdirSync(cacheDir, { recursive: true });
  let T = null;
  if (twin) {
    T = root0 ? wam.list().accounts.find((a) => a.name === 'Cx Twin').id : wam.createCodexSubscription({ name: 'Cx Twin' }).id;
    if (!root0) for (const id of [A, T]) { wam.setEmail(id, 'held@example.com'); fs.writeFileSync(path.join(cacheDir, id + '.json'), JSON.stringify({ fetchedAt: Date.now() - 60e3, source: 'codex-rate-limits', limitId: 'codex', fiveHour: null, sevenDay: { utilization: 1, usedPercent: 100, windowMinutes: 10080, resetsAt: twin } })); }
    wam.signinFacts = () => ({ state: 'unknown', why: 'not-read-yet' }); wam._readAuthFor = () => ({ loggedIn: true });   // PLACED: grouped by the address both rows declare; the login a helper needs is there
  }
  const settings = { 'codex.limitResetCredit': mode, 'spend.unattendedPerIdentityHour': hour };
  const sessions = new Map(), wrote = [], notices = [], said = [], locals = {};
  if (session) {
    const bd = path.join(root, 'data', 'session-buffers'); fs.mkdirSync(bd, { recursive: true });
    fs.writeFileSync(path.join(bd, 'cx1.json'), JSON.stringify({ caps: keyed ? { resetCreditKey: true, resetCreditReadFirst: readsFirst } : {} }));
    sessions.set('cx1', { backend: 'codex', mode: 'chat', host: null, _webuiId: 'cx1', backendSessionId: 'thread-1', _accountId: A, name: 'cx-conv', createdAt: Date.now(), _normalizer: { injectPeerCard: (c) => { if (cards) cards.push(c); return c; } }, _isStreaming: warm, _turnState: warm ? 'running' : 'idle', _lastPtyDataAt: Date.now(), pty: { write: (x) => { wrote.push(String(x)); } } });
  }
  if (pool) {
    const nowS = Math.floor(Date.now() / 1000), at = (u) => ({ fetchedAt: Date.now() - 60e3, source: 'codex-rate-limits', limitId: 'codex', fiveHour: { utilization: u, usedPercent: u * 100, windowMinutes: 300, resetsAt: nowS + 3600 }, sevenDay: { utilization: u, usedPercent: u * 100, windowMinutes: 10080, resetsAt: nowS + 3 * 86400 } });
    fs.writeFileSync(path.join(cacheDir, A + '.json'), JSON.stringify(at(0.5))); fs.writeFileSync(path.join(cacheDir, B + '.json'), JSON.stringify(at(0.2)));
    const s1 = sessions.get('cx1'); Object.assign(s1, { _accountId: P, _heldPoolMember: A });
    sessions.set('cx2', { ...s1, _webuiId: 'cx2', backendSessionId: 'thread-2', name: 'cx-conv-2', pty: { write: (x) => { wrote.push(String(x)); } } });
    fs.copyFileSync(path.join(root, 'data', 'session-buffers', 'cx1.json'), path.join(root, 'data', 'session-buffers', 'cx2.json'));
  }
  const eng = quiet(() => engine.create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions,
    wss: page ? page.wss : { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { }, serverNotice: (id, text, more) => { if (page && !page.open) return 0; notices.push(String(text)); said.push((more && more.i18n) || null); },
    serverSetting: (k) => settings[k], getAccounts: () => wam, getHosts: () => null, getUsageHistory: () => null,
    recordUsageAttribution() { }, adapterRegistry: { get() { return null; } },
    getAutoResume: () => ({ armIfEnabled: (id) => { if (arms) arms.push(id); }, noteRecovered() { }, noteFireOutcome() { }, noteNoPoolTarget() { }, statusFor: () => null, enabledFor: () => false, fireNow() { }, ...(pool ? { armStamp: () => 1 } : {}) }),
    getQuotaProbe: () => null, getUserTodos: () => todos, ...(helper ? { resetCreditHelper: helper } : {}),
  }));
  const routes = {};
  registerResetCreditRoutes({ get: (p, h) => { routes['GET ' + p] = h; }, post: (p, h) => { routes['POST ' + p] = h; } }, { engine: eng });
  const call = (method, body = {}, id = A) => quietly(() => new Promise((resolve) => {
    const res = { code: 200, body: null, status(c) { this.code = c; return this; }, json(o) { this.body = o; resolve(this); return this; }, set() { return this; } };
    Promise.resolve(routes[`${method} /api/accounts/:id/reset-credit`]({ params: { id }, body, query: {}, headers: {} }, res)).catch((e) => resolve({ code: 'threw', body: { error: e && e.message } }));
  }));
  const verbs = () => wrote.filter((x) => /"codex-reset-credit"/.test(x)).length;
  return { root, A, B, P, T, locals, eng, call, verbs, wrote, notices, said, wam, sessions, session: sessions.get('cx1') || null, file: path.resolve(path.join(root, 'data', 'reset-credit-tries.json')) };
}
/** an attempt that WENT OUT and got no answer before the stop (the money case: it may have landed) */
const TRIES = (A) => JSON.stringify({ v: 1, at: Date.now(), tries: [{ key: A, at: Date.now() - 60e3, sentAt: Date.now() - 59e3, sid: 'cx1', via: 'session', origin: 'user', idempotencyKey: 'k-held-1', identity: { key: A, name: 'Cx Held' }, charged: false }] });
const heldOf = (w) => (typeof w.eng._resetCreditTriesHeld === 'function' ? w.eng._resetCreditTriesHeld() : null);
const settle = async (w) => { const p = typeof w.eng._resetCreditTriesReading === 'function' ? w.eng._resetCreditTriesReading() : null; if (p) await p; };

console.log('① a failed READ of the attempts at the start, then a press — held, refused by name, read again at the press');
const heldRun = async (engine) => {
  const w0 = world({ engine });
  const bytes = TRIES(w0.A);
  fs.writeFileSync(w0.file, bytes);
  const items = [], done = [];
  const todos = { add: (k, it) => { items.push(it); return { id: `ut-held-${items.length}` }; }, get: (id) => ({ id, status: done.includes(id) ? 'done' : 'open' }), setStatus: (id, st) => { if (st === 'done') done.push(id); } };
  const realRead = fs.readFileSync, realP = fs.promises.readFile;
  let boots = 0, rereads = 0;
  fs.readFileSync = function (p, ...a) { if (!boots && path.resolve(String(p)) === w0.file) { boots++; throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); } return realRead.call(this, p, ...a); };
  fs.promises.readFile = async function (p, ...a) { if (!rereads && path.resolve(String(p)) === w0.file) { rereads++; throw Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' }); } return realP.call(this, p, ...a); };
  let w;
  try { w = world({ engine, root: w0.root, todos, session: true }); } finally { fs.readFileSync = realRead; }
  const st = heldOf(w);
  const held = { boots, code: st && st.code, records: w.eng._resetCreditTries.size };
  try {
    const g1 = await w.call('GET'); await settle(w);   // the dialog opens: its read again FAILS too (EIO) — still held
    held.preview = g1.body && g1.body.code; held.stillHeld = !!heldOf(w);
    const p1 = await w.call('POST', { sessionId: 'cx1' });   // the press: refused by name; its own read again answers (after it)
    held.post = { code: p1.code, as: p1.body && p1.body.code }; held.verbs = w.verbs(); held.kept = realRead(w0.file, 'utf8') === bytes;
    held.items = items.length; held.text = items[0] && items[0].text;
    await settle(w);
  } finally { fs.promises.readFile = realP; }
  const t = w.eng._resetCreditTries.get(w.A);
  const g2 = await w.call('GET');
  const after = { held: !!heldOf(w), rereads, outcome: t ? t.outcome : null, charged: !!(t && t.charged), key: t ? t.idempotencyKey : null, preview: g2.body && g2.body.code, unsettled: !!(g2.body && g2.body.unsettled), resolved: done.length, verbs: w.verbs() };
  return { held, after, onDisk: realRead(w0.file, 'utf8') };
};
const h = await heldRun(engMod);
console.log(`    facts: ${JSON.stringify({ held: h.held, after: h.after })}`);
ok(h.held.boots === 1 && h.held.code === 'EIO' && h.held.records === 0, 'the start\'s read FAILS (EIO): the attempts are HELD (code EIO) — none taken in as «no attempts»', h.held);
ok(h.held.preview === 'attempts_unread' && h.held.stillHeld && h.held.post.code === 409 && h.held.post.as === 'attempts_unread' && h.held.verbs === 0, 'a press while held: the dialog says attempts_unread (its read again failed too: still held), the POST answers 409 attempts_unread — no verb to the wrapper, no key minted', h.held);
ok(h.held.kept, 'the healthy file is untouched byte for byte while held (never written over)', h.held);
ok(h.held.items === 1 && /could not be read — no reset credit is used until they read again; this heals by itself/.test(h.held.text || ''), 'ONE For-you item: the records could not be read, no credit is used until they read, it heals by itself', h.held);
ok(!h.after.held && h.after.rereads === 1 && h.after.outcome === 'unknown' && h.after.charged && h.after.key === 'k-held-1' && h.after.resolved === 1, 'READ AGAIN at the press: the attempt that went out is back — unknown and charged (its own key), the hold lifted, the item resolved', h.after);
ok((h.after.unsettled || h.after.preview === 'cooldown') && h.after.preview !== 'attempts_unread' && h.after.verbs === 0, 'THE FLOOR HOLDS after the lift: the attempt that may have landed blocks a free press (the next press must read the account first) — never a second key on a guess', h.after);
const FROM = '  if (a.state === \'unreadable\') { holdResetCreditTries(a); return 0; }\n';
const hx = await heldRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, FROM, '  if (a.state === \'unreadable\') return 0;\n', 'the release\'s «no attempts»'), 'rct-no-attempts'));
ok(!hx.held.code && hx.held.post.as !== 'attempts_unread' && hx.held.verbs === 1 && !hx.held.kept && !hx.onDisk.includes('k-held-1'), 'RED CONTROL (the release\'s read: a failed read is «no attempts»): the press goes — a second key minted, the file WRITTEN OVER (the attempt that went out is gone from disk)', { held: hx.held, onDisk: hx.onDisk.slice(0, 120) });

console.log('② bytes that do not parse and CANNOT be set aside — their only copy, held');
const asideRun = async (engine) => {
  const w0 = world({ engine });
  const torn = '{"v":1,"tries":[{"key":"' + w0.A + '","at":1';
  fs.writeFileSync(w0.file, torn);
  const realRename = fs.renameSync;
  fs.renameSync = function (a, b) { if (path.resolve(String(a)) === w0.file) throw Object.assign(new Error('EACCES: permission denied, rename'), { code: 'EACCES' }); return realRename.call(this, a, b); };
  let w;
  try { w = world({ engine, root: w0.root, todos: { add: () => ({ id: 'ut-aside' }) } }); } finally { fs.renameSync = realRename; }
  const st = heldOf(w);
  const g = await w.call('GET');
  return { code: st && st.code, preview: g.body && g.body.code, kept: fs.readFileSync(w0.file, 'utf8') === torn };
};
const a2 = await asideRun(engMod);
ok(a2.code === 'set-aside failed' && a2.preview === 'attempts_unread' && a2.kept, 'torn bytes whose set-aside is refused (EACCES): HELD (set-aside failed), every use refused by name, the bytes kept as they are — never started empty over their only copy', a2);
const ASIDE = '  if (a.state === \'unreadable\') { holdResetCreditTries({ code: \'set-aside failed\', why: \'its bytes did not parse and could not be set aside\', asideFailed: true }); return 0; }';   // line 429's follow: in settleTornTries now
const ax = await asideRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, ASIDE, '  if (false) { }', 'a failed set-aside starts empty'), 'rct-aside-empty'));
ok(!ax.code && ax.preview !== 'attempts_unread', 'RED CONTROL (a failed set-aside starts empty, the release\'s road): nothing held — the next write takes the only copy of those bytes — red', ax);

console.log('③ the refusal in words');
ok(RC.REFUSAL_CODES.includes('attempts_unread') && RC.refusalLine('attempts_unread').key !== RC.refusalLine('zzz').key && /could not be read/.test(RC.refusalLine('attempts_unread').key) && /until the file can be read/.test(RC.refusalLine('attempts_unread').key) && /attempts file in VibeSpace’s data folder and its access/.test(RC.refusalLine('attempts_unread').key) && !/data\//.test(RC.refusalLine('attempts_unread').key) && !/heals by itself/.test(RC.refusalLine('attempts_unread').key), 'attempts_unread is a refusal of the dialog\'s table with its own sentence — «until the file can be read», the file and its access, never «heals by itself» (never the generic «the server refused it»)', RC.refusalLine('attempts_unread'));

const EIO = () => Object.assign(new Error('EIO: i/o error, read'), { code: 'EIO' });
/** a world whose START read failed (EIO): the attempts held from the start — `then(w)` runs inside it */
const heldWorld = async (engine, { bytes = null, opts = {}, failStart = 'EIO' } = {}) => {
  const w0 = world({ engine });
  const b = bytes == null ? TRIES(w0.A) : bytes;
  fs.writeFileSync(w0.file, b);
  const realRead = fs.readFileSync, realRename = fs.renameSync;
  let boots = 0;
  if (failStart === 'EIO') fs.readFileSync = function (p, ...a) { if (!boots && path.resolve(String(p)) === w0.file) { boots++; throw EIO(); } return realRead.call(this, p, ...a); };
  if (failStart === 'aside') fs.renameSync = function (a, c) { if (path.resolve(String(a)) === w0.file) throw Object.assign(new Error('EACCES: permission denied, rename'), { code: 'EACCES' }); return realRename.call(this, a, c); };
  let w;
  try { w = world({ engine, root: w0.root, ...opts }); } finally { fs.readFileSync = realRead; fs.renameSync = realRename; }
  return { w, bytes: b, file: w0.file };
};
const tick = () => new Promise((z) => setImmediate(z));

console.log('④ THE AUTOMATIC RUNG while the attempts are held — the writer\'s own guard is its only door');
const autoRun = async (engine) => {
  const cards = [];
  const realP = fs.promises.readFile;
  let H;
  fs.promises.readFile = async function (p, ...a) { if (H && path.resolve(String(p)) === H.file) throw EIO(); return realP.call(this, p, ...a); };   // every read again fails: held through the leg
  try {
    H = await heldWorld(engine, { opts: { todos: { add: () => ({ id: 'ut-auto' }) }, session: true, mode: 'auto', warm: true, cards } });
    const { w } = H, s = w.session, nowS = Math.floor(Date.now() / 1000);
    quiet(() => w.eng.recordCodexQuotaSignal(s, { type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 50, window_minutes: 10080, resets_at: nowS + 3 * 86400 }, secondary: null } }));
    { const t0 = Date.now(); while (Date.now() < t0 + 2) { } }   // the wall comes LATER than the read (the cache keeps the newer file)
    quiet(() => w.eng.recordCodexQuotaSignal(s, { type: 'task_failed', codexErrorInfo: 'usage_limit_reached', resetsAt: nowS + 7200 }));
    await tick(); await settle(w);
    const card = cards.find((c) => c && c.resetCredit) || null;
    return { held: !!heldOf(w), verbs: w.verbs(), minted: w.eng._resetCreditTries.size, refused: card ? card.resetCredit.refused || null : null, text: card ? String(card.text).slice(-460) : null, kept: fs.readFileSync(H.file, 'utf8') === H.bytes };
  } finally { fs.promises.readFile = realP; }
};
const au = await autoRun(engMod);
console.log(`    facts: ${JSON.stringify(au)}`);
ok(au.held && au.verbs === 0 && au.minted === 0 && au.kept, 'the automatic rung at a wall while held: NO verb to the wrapper, NO attempt minted, the file untouched', au);
ok(au.refused === 'attempts_unread' && /Not used automatically: the reset-credit attempt records could not be read \(EIO\)/.test(au.text || '') && !/unattended-spend ceiling/.test(au.text || ''), 'the wall card names the TRUE reason (the attempt records could not be read) and carries the writer\'s own code — never «the unattended-spend ceiling refused it»', au);
const aux = await autoRun(MUT.load('src/server/usage-pool-engine.js', anchored(anchored(ESRC, '  { const held = resetCreditTriesRefusal({ press: true }); if (held) { console.log(`[codex] reset credit refused for ${session._webuiId}: ${held.why}`); return held; } }   // B-f276\'s remainder: the floor is in a file that could not be read\n', '', 'the writer\'s guard taken out'), '  if (!persistResetCreditTries()) {\n', '  if (!persistResetCreditTries() && false) {\n', 'the save\'s answer not asked (r2973\'s belt)'), 'rct-auto-unguarded'));
ok(aux.verbs > 0 || aux.minted > 0, 'RED CONTROL (the writer\'s own guard taken out, and r2973\'s belt — a save that did not land is not asked — with it: the two doors of that road): the automatic rung spends while the attempts are held — a verb goes out, an attempt is minted — red', aux);

console.log('⑤ THE HELPER\'s writer while held');
const helperRun = async (engine) => { const { w } = await heldWorld(engine); return { held: !!heldOf(w), r: quiet(() => w.eng._writeResetCreditViaHelper(w.A, {})) }; };
const hp = await helperRun(engMod);
ok(hp.held && hp.r && hp.r.ok === false && hp.r.code === 'attempts_unread', 'the helper\'s writer while held refuses by name (attempts_unread) before it looks for its helper', hp);
const hpx = await helperRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  { const held = resetCreditTriesRefusal({ press: true }); if (held) return held; }   // B-f276\'s remainder: the floor is in a file that could not be read\n', '', 'the helper writer\'s guard taken out'), 'rct-helper-unguarded'));
ok(hpx.r && hpx.r.code !== 'attempts_unread', 'RED CONTROL (the helper writer\'s guard taken out): it goes on to look for its helper while held — red', hpx);

console.log('⑥ torn bytes found by a READ AGAIN are set aside OFF the loop');
const TORN = '{"v":1,"tries":[{"key":"x","at":1';
const asyncAsideRun = async (engine) => {
  const H = await heldWorld(engine, { bytes: TORN });
  const realRename = fs.renameSync;
  let sync = 0;
  fs.renameSync = function (a, c) { if (path.resolve(String(a)) === H.file) sync++; return realRename.call(this, a, c); };
  try { await H.w.call('GET'); await settle(H.w); await tick(); } finally { fs.renameSync = realRename; }
  const dir = path.dirname(H.file);
  return { sync, held: !!heldOf(H.w), gone: !fs.existsSync(H.file), aside: fs.readdirSync(dir).filter((f) => f.startsWith('reset-credit-tries.json.corrupt-')).length };
};
const aa = await asyncAsideRun(engMod);
ok(aa.sync === 0 && !aa.held && aa.gone && aa.aside === 1, 'torn bytes found by the press\'s read again: set aside by an ASYNC rename (no synchronous rename after the start), the hold lifted as the release\'s «set aside»', aa);
const aax = await asyncAsideRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '    if (aside === \'async\') return asideTornTriesAsync(a, why, asideAs);   // line 429\'s follow (r2413 (1)): the READ-AGAIN road never renames on the loop\n', '', 'the read again renames on the loop'), 'rct-aside-sync'));
ok(aax.sync === 1, 'RED CONTROL (the read-again road with the boot\'s synchronous rename): a rename runs ON THE LOOP against the storage that just failed — red', aax);

console.log('⑦ a set-aside that FAILED is tried again by a press alone, never the pool\'s pass');
const passRun = async (engine) => {
  const H = await heldWorld(engine, { bytes: TORN, failStart: 'aside' });
  const realP = fs.promises.readFile;
  let reads = 0;
  fs.promises.readFile = async function (p, ...a) { if (path.resolve(String(p)) === H.file) reads++; return realP.call(this, p, ...a); };
  let pass = -1, press = -1;
  try {
    quiet(() => H.w.eng.kickPoolEval({ kick: false })); await tick(); await tick(); await H.w.eng._poolRoundsSettled(); await settle(H.w);
    pass = reads;
    await H.w.call('GET'); await settle(H.w);
    press = reads - pass;
  } finally { fs.promises.readFile = realP; }
  return { code: (heldOf(H.w) || {}).code || null, pass, press };
};
const pr = await passRun(engMod);
ok(pr.pass === 0 && pr.press === 1, 'held because the start\'s set-aside FAILED: the pool\'s own pass reads nothing (no rename tried again on its round); a person\'s press reads it again', pr);
const prx = await passRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (by !== \'press\' && H.asideFailed) return null;   // line 429\'s follow (r2413 (1)): a set-aside that failed is tried again by a person\'s press alone, never the pool\'s round\n', '', 'the pool tries a failed set-aside again'), 'rct-pass-aside'));
ok(prx.pass > 0, 'RED CONTROL (the pool\'s pass reads a failed set-aside again): every pass meets the storage that just failed — red', prx);

console.log('⑧ a read again that never settles — bounded');
const stuckRun = async (engine) => {
  const H = await heldWorld(engine);
  const realP = fs.promises.readFile, realNow = Date.now;
  let reads = 0;
  fs.promises.readFile = function (p, ...a) { if (path.resolve(String(p)) === H.file) { reads++; return new Promise(() => { }); } return realP.call(this, p, ...a); };   // a dead mount: never answers
  const out = {};
  try {
    await H.w.call('GET'); out.first = reads;   // the press's read again: hung
    await H.w.call('GET'); out.within = reads;   // inside the bound: it rides the one in flight
    quiet(() => H.w.eng.kickPoolEval({ kick: false })); await tick(); await tick(); await H.w.eng._poolRoundsSettled(); out.pass = reads;   // the pool's round never starts another
    Date.now = () => realNow() + 31_000;
    await H.w.call('GET'); out.past = reads;   // past the bound: the next press may read (still held)
    Date.now = () => realNow() + 62_000;   // past the bound again: only the cap holds the next press
    await H.w.call('GET'); out.max = reads;   // …never more than two at once
    out.held = !!heldOf(H.w);
  } finally { Date.now = realNow; fs.promises.readFile = realP; }
  return out;
};
const sk = await stuckRun(engMod);
ok(sk.first === 1 && sk.within === 1 && sk.pass === 1 && sk.past === 2 && sk.max === 2 && sk.held, 'a read again that never settles: inside the bound a press rides it, the pool\'s pass starts none, past the bound the next press reads again — still held, never more than two reads at once', sk);
const skx = await stuckRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '    if (by !== \'press\' || Date.now() - _resetCreditTriesReadAt < RESET_CREDIT_REREAD_BOUND_MS || _resetCreditTriesReads >= RESET_CREDIT_REREADS_MAX) return _resetCreditTriesReading;\n', '    return _resetCreditTriesReading;\n', 'one read for ever'), 'rct-stuck-forever'));
ok(skx.past === 1, 'RED CONTROL (no bound: the one read in flight for ever): a hung read keeps every later press from reading — the hold can never lift — red', skx);
const skm = await stuckRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '    if (by !== \'press\' || Date.now() - _resetCreditTriesReadAt < RESET_CREDIT_REREAD_BOUND_MS || _resetCreditTriesReads >= RESET_CREDIT_REREADS_MAX) return _resetCreditTriesReading;\n', '    if (by !== \'press\' || Date.now() - _resetCreditTriesReadAt < RESET_CREDIT_REREAD_BOUND_MS) return _resetCreditTriesReading;\n', 'no cap on the reads at once'), 'rct-stuck-nomax'));
ok(skm.max === 3, 'RED CONTROL (no cap): each press past the bound starts one more hung read — they pile up on the shared file threads — red', skm);

console.log('⑨ a cause that does not pass by itself');
const lastRun = async () => {
  const w0 = world({});
  fs.writeFileSync(w0.file, TRIES(w0.A));
  const items = [];
  const realRead = fs.readFileSync;
  let boots = 0;
  fs.readFileSync = function (p, ...a) { if (!boots && path.resolve(String(p)) === w0.file) { boots++; throw Object.assign(new Error('EACCES: permission denied, open'), { code: 'EACCES' }); } return realRead.call(this, p, ...a); };
  let w;
  try { w = world({ root: w0.root, todos: { add: (k, it) => { items.push(it); return { id: 'ut-last' }; } } }); } finally { fs.readFileSync = realRead; }
  const code = (heldOf(w) || {}).code || null;   // before the press: its read again (the file is healthy) lifts the hold
  const g = await w.call('GET'); await settle(w);
  return { code, text: items[0] && items[0].text, detail: items[0] && items[0].detail, error: g.body && g.body.error };
};
const lr = await lastRun();
ok(lr.code === 'EACCES' && /until the file can be read: check the reset-credit attempts file in VibeSpace’s data folder and its access/.test(lr.text || '') && !/data\//.test(lr.text || '') && /reset-credit-tries\.json/.test(lr.detail || '') && !/heals by itself/.test(lr.text || '') && /check the file and its access/.test(lr.detail || '') && /until the file can be read/.test(lr.error || '') && !/heals by itself/.test(lr.error || ''), 'a permission (EACCES) never says «heals by itself»: the item and the refusal say until the file can be read, and name the file and its access', lr);

console.log('H1 THE HOTFIX (主开发 r2899): a «not there» right after a failed read is read ONCE MORE — the verifier\'s scene, its answers placed');
const flapRun = async (engine) => {
  const realP = fs.promises.readFile;
  let n = 0, H;
  fs.promises.readFile = async function (p, ...a) { if (H && path.resolve(String(p)) === H.file && ++n === 1) throw Object.assign(new Error('ENOENT: stand-in'), { code: 'ENOENT' }); return realP.call(this, p, ...a); };   // the first read again: «not there» ONCE (a folder that flaps)
  const out = {};
  try {
    H = await heldWorld(engine, { opts: { todos: { add: () => ({ id: 'ut-h1' }) }, session: true } });   // the start's read fails (EIO): held
    const p1 = await H.w.call('POST', { sessionId: 'cx1' }); await settle(H.w);
    out.first = { post: p1.body && p1.body.code, held: !!heldOf(H.w) };
    const p2 = await H.w.call('POST', { sessionId: 'cx1' }); await settle(H.w);
    out.second = { post: p2.body && p2.body.code };
  } finally { fs.promises.readFile = realP; }
  const t = H.w.eng._resetCreditTries.get(H.w.A);
  return { ...out, held: !!heldOf(H.w), back: !!(t && t.idempotencyKey === 'k-held-1'), verbs: H.w.verbs(), onDisk: fs.readFileSync(H.file, 'utf8').includes('k-held-1') };
};
const fl = await flapRun(engMod);
console.log(`    facts: ${JSON.stringify(fl)}`);
ok(fl.first.post === 'attempts_unread' && fl.first.held && fl.second.post === 'attempts_unread' && !fl.held && fl.back && fl.verbs === 0 && fl.onDisk, 'held; a press is refused and its read again answers «not there» ONCE: STILL HELD; the next read reads the file — the attempt that went out is back, no second request, the file untouched', fl);
const flx = await flapRun(MUT.load('src/server/usage-pool-engine.js', anchored(anchored(anchored(ESRC, '  if (press && !_resetCreditTriesHeld && _resetCreditTriesUnseen && fs.existsSync(RESET_CREDIT_TRIES_FILE)) holdResetCreditTries({ code: \'appeared\', why: \'it appeared after it was read «not there» — it is read before anything is sent\' });\n', '', 'no look at the press'), '  if (!persistResetCreditTries()) {\n', '  if (!persistResetCreditTries() && false) {\n', 'the save\'s answer not asked'), '    if (H && !H.missingOnce) { H.missingOnce = true; console.warn(\'[reset-credit] data/reset-credit-tries.json answered «not there» right after it could not be read — still HELD: it is read once more before anything is taken as «no attempts»\'); return 0; }\n', '', 'one «not there» lifts'), 'rct-hf-once'));
ok(flx.verbs > 0, 'RED CONTROL (the candidate\'s shape: one «not there» lifts the hold, no look at the press, the save\'s answer not asked — r2973\'s two doors catch a single «not there» too): the next press SENDS A SECOND reset request — red', flx);

console.log('H2 THE HOTFIX: only two «not there» IN A ROW lift the hold — a failed read between starts the count again');
const rowRun = async (engine) => {
  const realP = fs.promises.readFile;
  const answers = ['ENOENT', 'EIO', 'ENOENT', 'ENOENT'];
  let H;
  fs.promises.readFile = async function (p, ...a) { if (H && path.resolve(String(p)) === H.file && answers.length) { const c = answers.shift(); throw Object.assign(new Error(c + ': stand-in'), { code: c }); } return realP.call(this, p, ...a); };
  const held = [];
  try {
    H = await heldWorld(engine, { opts: { todos: { add: () => ({ id: 'ut-h2' }) } } });
    for (let i = 0; i < 4; i++) { await H.w.call('GET'); await settle(H.w); held.push(!!heldOf(H.w)); }
  } finally { fs.promises.readFile = realP; }
  return { held };
};
const rw = await rowRun(engMod);
ok(rw.held.join() === 'true,true,true,false', '«not there» (held, read once more) · a failed read (held: the count starts again) · «not there» (held) · «not there» (two in a row: lifted as «no attempts»)', rw);
const rwx = await rowRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, 'missingOnce: false /* r2899: a failed read starts the «two in a row» again */,', 'missingOnce: !!(was && was.missingOnce),', 'the count carried over a failed read'), 'rct-hf-row'));
ok(rwx.held[2] === false, 'RED CONTROL (the count carried across a failed read): «not there», a failure, «not there» lifts it — never two in a row — red', rwx);

console.log('H3 THE HOTFIX + its follow (主开发 r2973 must 1): a file that appeared after «not there» refuses the press BEFORE anything is sent');
/** the file's attempt went out and was CHARGED by the life that wrote it (r2973: a fixture the revive does not charge) */
const TRIES_CHARGED = (A) => TRIES(A).replace('"charged":false', '"charged":true');
const appearRun = async (engine) => {
  const w0 = world({ engine });
  const w = world({ engine, root: w0.root, todos: { add: () => ({ id: 'ut-h3' }) }, session: true });   // its first read: «not there»
  fs.writeFileSync(w.file, TRIES_CHARGED(w.A));   // a late mount: the file appears AFTER the read that found it missing — never read
  const bytes = fs.readFileSync(w.file, 'utf8');
  const p1 = await w.call('POST', { sessionId: 'cx1' });   // the press: nothing is held yet, nothing known
  const h1 = heldOf(w);
  const first = { post: p1.body && p1.body.code, verbs: w.verbs(), held: h1 && h1.code, same: fs.readFileSync(w.file, 'utf8') === bytes, words: /appeared after they had been read as not there/.test(JSON.stringify(p1.body || {})), mem: w.eng._resetCreditTries.size };
  const p2 = await w.call('POST', { sessionId: 'cx1' }); await settle(w);   // refused while held; its read again reads the file
  const t = w.eng._resetCreditTries.get(w.A);
  const g3 = await w.call('GET');   // the dialog after the lift: the file's attempt is the floor now
  return { first, post2: p2.body && p2.body.code, back: !!(t && t.idempotencyKey === 'k-held-1'), held: !!heldOf(w), floor: !!(g3.body && (g3.body.unsettled || g3.body.code === 'cooldown')) && (g3.body && g3.body.code) !== 'attempts_unread', verbs: w.verbs(), same: fs.readFileSync(w.file, 'utf8').includes('k-held-1') };
};
const ap = await appearRun(engMod);
console.log(`    facts: ${JSON.stringify(ap)}`);
ok(ap.first.post === 'attempts_unread' && ap.first.verbs === 0 && ap.first.held === 'appeared' && ap.first.same && ap.first.words && ap.first.mem === 0, 'the press meets a file that appeared after «not there»: refused BY NAME before an attempt is opened — NO request sent, no attempt minted, the file untouched byte for byte, the words name the cause (it appeared; read first)', ap.first);
ok(ap.post2 === 'attempts_unread' && ap.back && !ap.held && ap.floor && ap.verbs === 0 && ap.same, 'the next press is refused and its read again reads the file: the attempt that went out is back and is THE FLOOR (the dialog after the lift says it blocks a free press); NO request sent by either press', ap);
const apx = await appearRun(MUT.load('src/server/usage-pool-engine.js', anchored(anchored(ESRC, '  if (press && !_resetCreditTriesHeld && _resetCreditTriesUnseen && fs.existsSync(RESET_CREDIT_TRIES_FILE)) holdResetCreditTries({ code: \'appeared\', why: \'it appeared after it was read «not there» — it is read before anything is sent\' });\n', '', 'no look at the press'), '  if (!persistResetCreditTries()) {\n', '  if (!persistResetCreditTries() && false) {\n', 'a save that did not land is not asked'), 'rct-hf-appear'));
ok(apx.first.verbs > 0, 'RED CONTROL (029124e08: no look at the press, the save\'s answer not asked): the first press SENDS a reset request over the attempt on disk nobody read — red', apx.first);

console.log('H4 THE HOTFIX\'s follow (主开发 r2973 must 2): a read that keeps an attempt of THIS life writes it AT ONCE; the merge keeps every record');
const mergeRun = async (engine) => {
  const w0 = world({ engine });
  const w = world({ engine, root: w0.root, todos: { add: () => ({ id: 'ut-h4' }) }, session: true });   // «not there»
  fs.writeFileSync(w.file, TRIES_CHARGED(w.A));   // it appears (charged by the life that wrote it: the read charges nothing)
  await w.call('POST', { sessionId: 'cx1' });   // refused: held «appeared» (H3)
  // PLACED — the state the must names: attempts of THIS life in memory and on no disk (sent, charged; one with a prior of its own),
  // and one on an account the file does not name
  const now = Date.now();
  const rec = (key, at, k, prior = null) => ({ key, at, sentAt: at, sid: 'cx1', via: 'session', origin: 'user', resetsAtSec: 0, idempotencyKey: k, identity: { key, name: 'Cx Held' }, charged: true, outcome: null, followers: new Map(), timer: null, ackTimer: null, hold: null, prior });
  w.eng._resetCreditTries.set(w.A, rec(w.A, now, 'k-mine', rec(w.A, now - 30e3, 'k-mine-0')));
  w.eng._resetCreditTries.set('cx-elsewhere', rec('cx-elsewhere', now, 'k-other'));
  const p2 = await w.call('POST', { sessionId: 'cx1' }); await settle(w);   // refused; its read again reads the file and merges
  const disk = fs.readFileSync(w.file, 'utf8');
  const w2 = world({ engine, root: w0.root });   // A RESTART: the next life reads what is on disk
  const chain = []; for (let x = w2.eng._resetCreditTries.get(w.A); x && chain.length < 8; x = x.prior) chain.push(x.idempotencyKey);
  return { post2: p2.body && p2.body.code, held: !!heldOf(w), disk: Object.fromEntries(['k-mine', 'k-mine-0', 'k-held-1', 'k-other'].map((k) => [k, disk.includes(k)])), chain, other: !!w2.eng._resetCreditTries.get('cx-elsewhere') };
};
const mg = await mergeRun(engMod);
console.log(`    facts: ${JSON.stringify(mg)}`);
ok(!mg.held && Object.values(mg.disk).every(Boolean) && mg.chain[0] === 'k-mine' && mg.chain.includes('k-mine-0') && mg.chain.includes('k-held-1') && mg.other, 'the read lifts and WRITES AT ONCE: this life\'s attempt, its own prior, the file\'s attempt (at the END of the chain) and the attempt on an account the file does not name are all on disk — a restart reads every one back', mg);
const mgx = await mergeRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (charged || kept) persistResetCreditTries();\n', '  if (charged) persistResetCreditTries();\n', 'a write only for a charge'), 'rct-hf-mergew'));
ok(!mgx.disk['k-mine'] && !mgx.disk['k-other'], 'RED CONTROL (029124e08: written only when the read charged a record — the file\'s is charged already): this life\'s attempts are on NO disk after the merge, and the restart has lost them — red', mgx);
const mgc = await mergeRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '      if (Number(cur.at) >= Number(t.at)) keepAsPrior(cur, t); else { keepAsPrior(t, cur); _resetCreditTries.set(t.key, t); }\n', '      if (Number(cur.at) > Number(t.at)) { if (!cur.prior) cur.prior = t; } else _resetCreditTries.set(t.key, t);\n', 'the merge of 029124e08'), 'rct-hf-chain'));
ok(!mgc.disk['k-held-1'] && !mgc.chain.includes('k-held-1'), 'RED CONTROL (029124e08\'s merge: the file\'s record is a prior only when the head has none): the file\'s attempt is DROPPED — on no disk after the write — red', mgc);

console.log('H5 THE HOTFIX\'s follow (r2973 must 1, the helper road): the look at the press comes before the helper is even looked for');
const helperAppear = async (engine) => {
  const w0 = world({ engine });
  const w = world({ engine, root: w0.root, todos: { add: () => ({ id: 'ut-h5' }) } });   // «not there»; no conversation: the helper's road
  fs.writeFileSync(w.file, TRIES_CHARGED(w.A));
  const r = quiet(() => w.eng._writeResetCreditViaHelper(w.A, {}));
  return { code: r && r.code, held: heldOf(w) && heldOf(w).code, mem: w.eng._resetCreditTries.size };
};
const ha = await helperAppear(engMod);
ok(ha.code === 'attempts_unread' && ha.held === 'appeared' && ha.mem === 0, 'the helper\'s writer meets a file that appeared: refused by name (attempts_unread) before it looks for its helper — nothing minted', ha);
const hax = await helperAppear(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (press && !_resetCreditTriesHeld && _resetCreditTriesUnseen && fs.existsSync(RESET_CREDIT_TRIES_FILE)) holdResetCreditTries({ code: \'appeared\', why: \'it appeared after it was read «not there» — it is read before anything is sent\' });\n', '', 'no look at the press'), 'rct-hf-helper'));
ok(hax.code !== 'attempts_unread', 'RED CONTROL (no look at the press): the helper\'s writer goes on to look for its helper over a file nobody read — red', hax);

console.log('H6 THE HOTFIX\'s follow (r2973 must 1): NOTHING IS SENT AFTER A SAVE THAT DID NOT LAND — the file lands between the look and the save');
const windowRun = async (engine) => {
  const w0 = world({ engine });
  const w = world({ engine, root: w0.root, todos: { add: () => ({ id: 'ut-h6' }) }, session: true });   // «not there»
  fs.writeFileSync(w.file, TRIES_CHARGED(w.A));
  const bytes = fs.readFileSync(w.file, 'utf8');
  const realE = fs.existsSync;
  fs.existsSync = function (p, ...x) { return path.resolve(String(p)) === w.file ? false : realE.call(this, p, ...x); };   // PLACED: the press's look misses it (it lands just after)
  let p1;
  try { p1 = await w.call('POST', { sessionId: 'cx1' }); } finally { fs.existsSync = realE; }
  return { post: p1.body && p1.body.code, verbs: w.verbs(), held: heldOf(w) && heldOf(w).code, mem: w.eng._resetCreditTries.size, same: fs.readFileSync(w.file, 'utf8') === bytes, marked: !!(w.session && w.session._codexResetTriedAt) };
};
const wn6 = await windowRun(engMod);
ok(wn6.post === 'attempts_unread' && wn6.verbs === 0 && wn6.held === 'appeared' && wn6.mem === 0 && wn6.same && !wn6.marked, 'the save CREATES only (a hard link: EEXIST) — it finds the file, holds the store, and the attempt is BACKED OUT: no request sent, nothing in memory, the conversation not marked, the file untouched byte for byte', wn6);
const wnx = await windowRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (!persistResetCreditTries()) {\n', '  if (!persistResetCreditTries() && false) {\n', 'the save\'s answer not asked'), 'rct-hf-belt'));
ok(wnx.verbs > 0, 'RED CONTROL (the save\'s answer not asked, as at 029124e08): the request GOES OUT after a save that did not land — red', wnx);
const wnl = await windowRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '    if (_resetCreditTriesUnseen) {\n      let made = false;\n', '    if (false) {\n      let made = false;\n', 'the rename over whatever is there'), 'rct-hf-link'));
ok(!wnl.same, 'RED CONTROL (the rename over whatever is there, no create-only write): the file nobody read is WRITTEN OVER — red', wnl);

console.log('H7 (r3154 (1)(2)): an attempt whose save FAILS — the automatic rung names it as itself and tries ONCE a limit event; the dialog\'s code');
const unwRun = async (engine) => {
  const cards = [];
  const w = world({ engine, session: true, mode: 'auto', warm: true, cards });
  const s = w.session, nowS = Math.floor(Date.now() / 1000);
  const realW = fs.writeFileSync;
  let tries = 0;
  fs.writeFileSync = function (p, ...a) { if (String(p).startsWith(w.file + '.tmp')) { tries++; throw Object.assign(new Error('EIO: i/o error, write'), { code: 'EIO' }); } return realW.call(this, p, ...a); };   // PLACED: the attempts' save fails (the data folder refuses the write)
  let post = null;
  try {
    quiet(() => w.eng.recordCodexQuotaSignal(s, { type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 50, window_minutes: 10080, resets_at: nowS + 3 * 86400 }, secondary: null } }));
    { const t0 = Date.now(); while (Date.now() < t0 + 2) { } }   // the wall comes LATER than the read
    quiet(() => w.eng.recordCodexQuotaSignal(s, { type: 'task_failed', codexErrorInfo: 'usage_limit_reached', resetsAt: nowS + 7200 }));
    await tick();
    quiet(() => w.eng.recordCodexQuotaSignal(s, { type: 'task_failed', codexErrorInfo: 'usage_limit_reached', resetsAt: nowS + 7200 }));   // the SAME limit event, signalled again
    await tick();
    const autoTries = tries;
    const p = await w.call('POST', { sessionId: 'cx1' });   // a person's press meets the same failing write
    post = { code: p.code, as: p.body && p.body.code, autoTries };
  } finally { fs.writeFileSync = realW; }
  const card = cards.find((c) => c && c.resetCredit) || null;
  return { post, verbs: w.verbs(), refused: card ? card.resetCredit.refused || null : null, ceiling: cards.some((c) => /unattended-spend ceiling/.test(String((c && c.text) || ''))) };
};
const u7 = await unwRun(engMod);
console.log(`    facts: ${JSON.stringify(u7)}`);
ok(u7.refused === 'attempts_unwritten' && !u7.ceiling && u7.post.autoTries === 1 && u7.verbs === 0, 'the automatic rung meets a save that fails: NOTHING sent, its wall card names the failed write (attempts_unwritten — never the spend ceiling\'s words), and the same limit event signalled again is NOT tried again (one try a limit event)', u7);
ok(u7.post.code === 409 && u7.post.as === 'attempts_unwritten' && RC.REFUSAL_CODES.includes('attempts_unwritten') && RC.refusalLine('attempts_unwritten').key !== RC.refusalLine('zzz').key && /could not be written to disk — nothing was sent/.test(RC.refusalLine('attempts_unwritten').key), 'a person\'s press: 409 attempts_unwritten, and the dialog draws its OWN line (nothing was sent, no credit used) — never the default sentence with the hub\'s English inside', u7.post);
ok(/appeared after they had been read as not there/.test(RC.refusalLine('attempts_unread', { appeared: true }).key) && RC.refusalLine('attempts_unread', { appeared: true }).key !== RC.refusalLine('attempts_unread').key, 'the «appeared» hold has its OWN line in the dialog (the reply marks `appeared`)');
const u7x = await unwRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, "    if (!wr.ok) { if (wr.code === 'attempts_unread' || wr.code === 'attempts_unwritten') { wallCard(wr.why, wr.code); return 'skipped'; }", "    if (!wr.ok) { if (wr.code === 'attempts_unread') { wallCard(wr.why, wr.code); return 'skipped'; }", 'the card branch before r3154'), 'rct-sm-card'));   // stale-pins: kept (the red control's mutant puts the card branch before r3154 back)
ok(u7x.ceiling || u7x.refused !== 'attempts_unwritten', 'RED CONTROL (the card branch before r3154): the failed write is told as «the unattended-spend ceiling refused it» — red', u7x);
const u7w = await unwRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, "    if (!wr.ok && wr.code === 'attempts_unwritten') session._resetCreditUnwrittenFor = `${key}|${R || '?'}`;\n", '', 'no wait after a back-out'), 'rct-sm-wait'));
ok(u7w.post.autoTries > 1, 'RED CONTROL (no wait after a back-out): the automatic road tries again at every wall signal while the write keeps failing — red', u7w.post);

console.log('H8 (r3154 (3)): the HELPER road\'s back-out — nothing spawned after a save that did not land');
const helperBelt = async (engine) => {
  const w0 = world({ engine });
  const w = world({ engine, root: w0.root, helper: { codexCmd: '/opt/stub/codex' } });   // «not there»; a helper that would carry the press
  w.wam._readAuthFor = () => ({ loggedIn: true });   // PLACED: the account's own login is there (the helper's condition)
  fs.writeFileSync(w.file, TRIES_CHARGED(w.A));
  const bytes = fs.readFileSync(w.file, 'utf8');
  const CRH = require(path.join(REPO, 'src/codex-reset-helper.js'));
  const real = CRH.consumeResetCreditViaAppServer;
  let spawned = 0;
  CRH.consumeResetCreditViaAppServer = async () => { spawned++; return { ok: false, skipped: true, why: 'stand-in' }; };   // never a real CLI
  const realE = fs.existsSync;
  fs.existsSync = function (p, ...x) { return path.resolve(String(p)) === w.file ? false : realE.call(this, p, ...x); };   // PLACED: the press's look misses it
  let r;
  try { r = quiet(() => w.eng._writeResetCreditViaHelper(w.A, {})); } finally { fs.existsSync = realE; CRH.consumeResetCreditViaAppServer = real; }
  await tick();
  return { code: r && r.code, appeared: !!(r && r.appeared), spawned, mem: w.eng._resetCreditTries.size, same: fs.readFileSync(w.file, 'utf8') === bytes };
};
const h8 = await helperBelt(engMod);
ok(h8.code === 'attempts_unread' && h8.appeared && h8.spawned === 0 && h8.mem === 0 && h8.same, 'the helper road: the save creates only (EEXIST over the file that appeared) — the attempt backed out, NO helper spawned, refused by name (attempts_unread, «appeared»), the file untouched', h8);
const h8x = await helperBelt(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (!persistResetCreditTries()) {\n', '  if (!persistResetCreditTries() && false) {\n', 'the save\'s answer not asked'), 'rct-sm-helper'));
ok(h8x.spawned > 0, 'RED CONTROL (the save\'s answer not asked): the helper is SPAWNED after a save that did not land — red', h8x);

console.log('H9 (r3154 (4)(5)): the written copy — synced before it takes the name, removed on every road');
const copyRun = async (engine, linkErr) => {
  const w = world({ engine, session: true });   // «not there»: the save links
  const realL = fs.linkSync;
  fs.linkSync = function (a, b) { if (path.resolve(String(b)) === w.file) throw Object.assign(new Error(linkErr + ': stand-in'), { code: linkErr }); return realL.call(this, a, b); };
  let p1;
  try { p1 = await w.call('POST', { sessionId: 'cx1' }); } finally { fs.linkSync = realL; }
  const left = fs.readdirSync(path.dirname(w.file)).filter((n) => n.startsWith(path.basename(w.file) + '.tmp')).length;
  let whole = false; try { whole = Array.isArray(JSON.parse(fs.readFileSync(w.file, 'utf8')).tries); } catch { whole = false; }
  return { code: p1.code, as: p1.body && p1.body.code, verbs: w.verbs(), left, exists: fs.existsSync(w.file), whole };
};
const c9a = await copyRun(engMod, 'EPERM');
ok(c9a.exists && c9a.whole && c9a.left === 0 && c9a.verbs === 1, 'a folder without hard links (EPERM): the exclusive create writes the file WHOLE (it parses), the copy is gone, the press goes', c9a);
const c9b = await copyRun(engMod, 'EACCES');
ok(c9b.as === 'attempts_unwritten' && c9b.verbs === 0 && c9b.left === 0 && !c9b.exists, 'a link that fails for ANOTHER reason (EACCES): the save fails — nothing sent (attempts_unwritten), no file made, and the written copy is REMOVED', c9b);
const c9x = await copyRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, "      } finally { try { fs.unlinkSync(tmp); } catch { } }   // r3154 (5)", '      } finally { }   // r3154 (5)', 'the copy left behind'), 'rct-sm-copy'), 'EACCES');
ok(c9x.left > 0, 'RED CONTROL (the copy\'s removal only on the good roads): a failed link leaves the written copy beside the store — red', c9x);
ok(/fs\.writeFileSync\(tmp, body, \{ flush: true \}\)/.test(ESRC) && /fs\.writeSync\(fd, body\); fs\.fsyncSync\(fd\);/.test(ESRC), 'MONEY RIDES THE WRITE: the copy is written synced (flush) before the link or the rename; the exclusive create is written whole and synced before the attempt can go out');

console.log('⑩ line 463\'s smalls (r2550 (1)(2)): while a set-aside\'s rename is out, NO read starts — presses past the bound, the pool\'s passes');
const TORN10 = '{"v":1,"tries":[{"key":"x","at":1';
const renameOutRun = async (engine) => {
  const items = [];
  const H = await heldWorld(engine, { opts: { todos: { add: (k, it) => { items.push(it); return { id: `ut-10-${items.length}` }; } } } });
  fs.writeFileSync(H.file, TORN10);   // torn when it is read again
  const realP = fs.promises.readFile, realR = fs.promises.rename, realNow = Date.now;
  let reads = 0, land = null;
  fs.promises.readFile = function (p, ...a) { if (path.resolve(String(p)) === H.file) reads++; return realP.call(this, p, ...a); };
  fs.promises.rename = function (a, b) { if (path.resolve(String(a)) === H.file) return new Promise((z) => { land = () => z(realR.call(fs.promises, a, b)); }); return realR.call(this, a, b); };
  const out = {};
  try {
    await H.w.call('GET');
    { const end = realNow() + 5000; while (!land && realNow() < end) await new Promise((z) => setTimeout(z, 5)); }   // the real read answers, then the rename starts
    out.renaming = !!land; out.first = reads;
    Date.now = () => realNow() + 61_000;   // past every bound: still nothing starts while the rename is out
    await H.w.call('GET'); await H.w.call('GET');
    quiet(() => H.w.eng.kickPoolEval({ kick: false })); await tick(); await tick(); await H.w.eng._poolRoundsSettled();
    out.during = reads;
    if (land) land();
    await settle(H.w); await tick();
    out.held = !!heldOf(H.w); out.lost = items.some((it) => /could not be read at start|set aside/i.test(String(it.text || '')));
  } finally { Date.now = realNow; fs.promises.readFile = realP; fs.promises.rename = realR; }
  return out;
};
const ro = await renameOutRun(engMod);
console.log(`    facts: ${JSON.stringify(ro)}`);
ok(ro.renaming && ro.first === 1 && ro.during === 1 && !ro.held, 'while the set-aside\'s rename is out no read starts (two presses past the bound, a pool pass): its own outcome settles the hold', ro);
const rox = await renameOutRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (_resetCreditTriesAsiding) return _resetCreditTriesReading;   // line 463\'s smalls (r2550 (1)(2)): a set-aside\'s rename is out — its own outcome settles the hold; no read starts meanwhile (the cap\'s count, the pool\'s 5 s)\n', '', 'reads during the rename'), 'rct-rename-read'));
ok(rox.during > rox.first, 'RED CONTROL (no guard): presses and the pool\'s pass start reads while the rename is out — the cap of two does not count it — red', rox);

console.log('⑪ line 463\'s smalls (r2550 (1)): the rename\'s end ALWAYS settles — «set aside as …» and the release\'s notice even when a read lifted the hold');
// the race the round named, made exact: a second read starts while the rename is out, the rename LANDS on disk, the second read
// answers «not there» and lifts the hold — and only then does the rename's own promise answer (the guard of ⑩ cut in every copy here)
const raceRun = async (engine) => {
  const items = [];
  const H = await heldWorld(engine, { opts: { todos: { add: (k, it) => { items.push(it); return { id: `ut-11-${items.length}` }; } } } });
  fs.writeFileSync(H.file, TORN10);
  const realP = fs.promises.readFile, realR = fs.promises.rename, realNow = Date.now;
  let n = 0, land = null, secondDone = null, gate = null;
  const second = new Promise((z) => { secondDone = z; });
  const opened = new Promise((z) => { gate = z; });
  fs.promises.readFile = function (p, ...a) {
    if (path.resolve(String(p)) !== H.file) return realP.call(this, p, ...a);
    if (++n === 1) return realP.call(this, p, ...a);
    return opened.then(() => realP.call(fs.promises, p, ...a)).finally(() => setTimeout(secondDone, 5));   // answers after the rename landed
  };
  fs.promises.rename = function (a, b) { if (path.resolve(String(a)) === H.file) return new Promise((z) => { land = () => z(realR.call(fs.promises, a, b).then(() => { gate(); return second; })); }); return realR.call(this, a, b); };
  try {
    await H.w.call('GET');
    { const end = realNow() + 5000; while (!land && realNow() < end) await new Promise((z) => setTimeout(z, 5)); }
    Date.now = () => realNow() + 61_000;
    await H.w.call('GET');   // the second read starts while the rename is out
    land();
    await second; await new Promise((z) => setTimeout(z, 30)); await tick();   // the second read answered, then the rename's own end ran
  } finally { Date.now = realNow; fs.promises.readFile = realP; fs.promises.rename = realR; }
  return { reads: n, held: !!heldOf(H.w), lost: items.some((it) => /set aside|could not be read at start/i.test(String(it.text || ''))) };
};
const noGuard = anchored(ESRC, '  if (_resetCreditTriesAsiding) return _resetCreditTriesReading;   // line 463\'s smalls (r2550 (1)(2)): a set-aside\'s rename is out — its own outcome settles the hold; no read starts meanwhile (the cap\'s count, the pool\'s 5 s)\n', '', 'reads during the rename');
const rc = await raceRun(MUT.load('src/server/usage-pool-engine.js', noGuard, 'rct-race-settle'));
ok(rc.reads === 2 && !rc.held && rc.lost, 'the race exact (⑩\'s guard cut in a copy): the second read lifts the hold as «not there», then the rename answers — and its settle STILL files the release\'s notice (the bytes were set aside)', rc);
// moved onto the train (r3509): the hotfix's «not there» read ONCE MORE (line 638) keeps the hold through the second read, so the
// release-era race this control guards needs that re-read cut too — else the hold still stands at the rename's end and the copy settles
const noGuardOnce = anchored(noGuard, '    if (H && !H.missingOnce) { H.missingOnce = true;', '    if (false) { H.missingOnce = true;', 'one «not there» lifts (the race of 463)');
const rcx = await raceRun(MUT.load('src/server/usage-pool-engine.js', anchored(noGuardOnce, '    .then((ok) => { _resetCreditTriesAsiding = false; return settleTornTries(a, why, asideAs, ok); });', '    .then((ok) => { _resetCreditTriesAsiding = false; return _resetCreditTriesHeld ? settleTornTries(a, why, asideAs, ok) : 0; });', 'the settle only while held'), 'rct-race-skip'));   // stale-pins: kept (the control restores the line before these smalls)
ok(rcx.reads === 2 && !rcx.lost, 'RED CONTROL (the settle only while held, as before — the guard cut too, and one «not there» lifting the hold as before the hotfix): the «set aside as …» line and the notice are never said — red', rcx);

console.log('⑫ line 463\'s smalls (r2550 (3)): the notice\'s words follow the cause');
const causeRun = async (engine) => {
  const items = [], redrawn = [];
  const todos = { add: (k, it) => { items.push(it); return { id: `ut-12-${items.length}` }; }, redrawItem: (pred, patch) => { if (pred({ id: 'ut-12-1' })) redrawn.push(patch); return 1; } };
  const H = await heldWorld(engine, { opts: { todos } });   // EIO: a passing cause — the passing words
  const realP = fs.promises.readFile;
  fs.promises.readFile = async function (p, ...a) { if (path.resolve(String(p)) === H.file) throw Object.assign(new Error('EACCES: permission denied, open'), { code: 'EACCES' }); return realP.call(this, p, ...a); };
  try { await H.w.call('GET'); await settle(H.w); } finally { fs.promises.readFile = realP; }   // the read again meets a permission
  return { code: (heldOf(H.w) || {}).code || null, filed: items.length, first: items[0] && items[0].text, redrawn: redrawn.length, now: redrawn[0] && redrawn[0].text };
};
const cr = await causeRun(engMod);
ok(cr.code === 'EACCES' && cr.filed === 1 && /heals by itself/.test(cr.first || '') && cr.redrawn === 1 && /until the file can be read/.test(cr.now || '') && !/heals by itself/.test(cr.now || ''), 'a passing fault (EIO) becomes a permission (EACCES) at the read again: the ONE notice is redrawn in the lasting words, never the first words for ever', cr);
const crx = await causeRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '    if (H.todoId && H.filedLasting !== H.lasting && !unread && typeof todos.redrawItem === \'function\') {\n', '    if (false) {\n', 'the first words kept'), 'rct-cause-kept'));
ok(crx.redrawn === 0, 'RED CONTROL (the words chosen once at filing, as before): a permission keeps saying «heals by itself» — red', crx);

console.log('⑬ line 463\'s smalls (r2550 (5)): a HELD start adopts the last run\'s open notice — never two the same');
const adoptRun = async (engine) => {
  const added = [];
  const last = { id: 'ut-last-run', origin: 'pool', status: 'open', text: 'The reset-credit attempt records could not be read — no reset credit is used until they read again; this heals by itself when they do' };
  const todos = { add: (k, it) => { added.push(it); return { id: `ut-13-${added.length}` }; }, snapshot: () => ({ open: [last], resolved: [] }), get: (id) => (id === last.id ? last : null), setStatus: (id, st) => { if (id === last.id) last.status = st; } };
  const H = await heldWorld(engine, { opts: { todos } });
  return { held: !!heldOf(H.w), added: added.length, todoId: (heldOf(H.w) || {}).todoId || null };
};
const ad = await adoptRun(engMod);
ok(ad.held && ad.added === 0 && ad.todoId === 'ut-last-run', 'a start that is itself HELD takes the last run\'s open «could not be read» notice as its own — no second notice the same', ad);
const adx = await adoptRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (!H.adoptAsked && typeof todos.snapshot === \'function\') {\n', '  if (false) {\n', 'never adopted'), 'rct-adopt-never'));
ok(adx.added === 1, 'RED CONTROL (never adopted, as before): the held start files its own beside the last run\'s — two the same — red', adx);

// ── THE HUB STANDS INSIDE A PRESS'S OWN SAVE (2026-12-22, 主开发 r15593 / r15672 — MONEY). The heavy test-reset-credit-ui runs these scenes in real
//    time with a short wait; here they run as behaviour at the PRODUCT's own wait (90 s) with the hub's CLOCK in hand: nothing waits, nothing
//    blocks. `stand` = the disk stands inside the attempts file's next write (the clock moves on in it), `refuse` = that write fails; every
//    timer armed or ended is seen, and one is run by hand the way a due timer runs
const inHand = () => {
  const realNow = Date.now, realSet = globalThis.setTimeout, realClear = globalThis.clearTimeout, realW = fs.writeFileSync;
  let add = 0, at = null, act = null;
  const arms = [], ended = new Set();
  Date.now = () => realNow() + add;
  globalThis.setTimeout = (fn, ms, ...a) => { const t = realSet(fn, ms, ...a); arms.push({ fn, ms, t }); return t; };
  globalThis.clearTimeout = (t) => { if (t) ended.add(t); return realClear(t); };
  fs.writeFileSync = function (p, ...a) { if (act && String(p) === at) { const f = act; act = null; f(); } return realW.call(this, p, ...a); };
  const next = (w, f) => { at = w.file + '.tmp'; act = f; };
  return { go: (ms) => { add += ms; }, stand: (w, ms) => next(w, () => { add += ms; }), refuse: (w, code) => next(w, () => { throw Object.assign(new Error(code + ': stand-in, write'), { code }); }), planted: () => act !== null,
    since: () => arms.length, waits: (from = 0) => arms.slice(from).filter((x) => x.ms === RC.RESET_CREDIT_ACK_MS || x.ms === 2000).map((x) => x.ms), run: (ms, from = 0) => { const x = arms.slice(from).filter((y) => y.ms === ms && !ended.has(y.t)).pop(); if (x) { ended.add(x.t); realClear(x.t); quiet(() => x.fn()); } return !!x; },
    isEnded: (t) => ended.has(t), off: () => { Date.now = realNow; globalThis.setTimeout = realSet; globalThis.clearTimeout = realClear; fs.writeFileSync = realW; } };
};
const PRESS = { sessionId: 'cx1' };
const said14 = (r) => [r.code, (r.body && r.body.code) || null];
const look = async (w) => { const g = await w.call('GET', PRESS); return (g.body && g.body.code) || (g.body && g.body.unsettled ? 'unsettled' : 'free'); };   // what a press would meet NOW (a press over «unsettled» reads the account first)
const twoPresses = (w) => quietly(() => Promise.all([w.call('POST', PRESS), w.call('POST', PRESS)]));   // both in ONE turn: the second waited in the socket while the first one's save stood
const keysOf = (w) => w.wrote.filter((x) => /"codex-reset-credit"/.test(x)).map((x) => JSON.parse(x).idempotencyKey);
const charges = (w) => (w.eng.spendGuard.snapshot().budget.instance || []).length;
const sentWord = (w, key) => quiet(() => w.eng.recordCodexQuotaSignal(w.session, { type: 'reset_credit_sent', idempotencyKey: key, attempt: 1 }));
const STAND_MS = 200_000;   // past the wait (90 s) and past a spend hold's life (3 min)
// the rule as it was before r15593, for the red copy: the table's two lines out, the wait counted from the press, no last listen
const PSRC = fs.readFileSync(path.join(REPO, 'src/reset-credit.js'), 'utf8');
const NO_LISTEN = (src) => anchored(src, '  arm(t.reportsSent ? () => { if (!t.outcome && !t.sentAt) arm(over, RESET_CREDIT_LISTEN_MS); } : over, RESET_CREDIT_ACK_MS);\n', '  arm(over, RESET_CREDIT_ACK_MS);\n', 'no last listen');
const pureWas = MUT.write('src/reset-credit.js', anchored(anchored(PSRC, "  if (!t.outcome && !sentAt && (t.landing === true || t.reportsSent !== false)) return { code: 'in_flight', until: Math.max(at + ackMs, now + 1000), armedAt: 0 };\n", '', 'the clock alone frees an unsent attempt'), "  if (t.landing === true) return 0; // its save is still out: nothing was handed to a carrier yet, whatever the clock says\n", '', 'a save that is out is no fact'), 'rct-14-pure-was');
const engWas = MUT.load('src/server/usage-pool-engine.js', NO_LISTEN(anchored(anchored(ESRC, "const resetCredit = require('../reset-credit.js');", `const resetCredit = require(${JSON.stringify(pureWas)});`, 'the table as it was'), '  t.landing = false; t.at = Date.now();\n', '  t.landing = false;\n', 'the wait counted from the press')), 'rct-14-was');

console.log('⑭ (r15672 (3)) the disk stands past the wait inside the first press\'s save, the second press waits in the socket');
const standRun = async (engine) => {
  const w = world({ engine, session: true }), H = inHand();
  try { H.stand(w, STAND_MS); const [a, b] = await twoPresses(w); const keys = keysOf(w); return { stood: !H.planted(), first: said14(a), second: said14(b), verbs: w.verbs(), keys: new Set(keys).size, open: w.eng._resetCreditTries.get(w.A).idempotencyKey === keys[0] }; } finally { H.off(); }
};
const s14 = await standRun(engMod);
console.log(`    facts: ${JSON.stringify(s14)}`);
ok(s14.stood && s14.first[0] === 200 && s14.second[0] === 409 && s14.second[1] === 'in_flight' && s14.verbs === 1 && s14.keys === 1 && s14.open, 'the save stood 200 s: the second press is 409 in_flight — ONE verb, ONE key, the first press\'s attempt is the open one', s14);
const s14x = await standRun(engWas);
ok(s14x.stood && s14x.first[0] === 200 && s14x.second[0] === 200 && s14x.verbs === 2 && s14x.keys === 2, 'RED CONTROL (the rule as it was: 90 s from the press, freed by the clock): the second press is let through — two verbs, TWO KEYS — red', s14x);

console.log('⑮ (r15672 (1)) the spend hold is taken anew where the wait is armed: it covers the wait and the last listen, however long the save stood');
const holdRun = async (engine) => {
  const w = world({ engine, session: true, hour: 1 }), H = inHand();   // ONE unattended turn an hour on this account: the press is that one
  // minutes went by on the leg's clock: the ledger's booked slots are too old to let a turn go, so the ask waits for the ledger's own write (B-574d) and is judged on the count
  const other = async () => { const v = await require(path.join(REPO, 'src/server/spend-guard.js')).askAtLandings(() => quiet(() => w.eng.spendGuard.authorize({ reason: 'auto-resume', session: null, sessionId: null, sessionName: null, identity: { key: w.A, name: 'Cx Held' } }))); return { ok: v.ok, why: v.why || null }; };
  try { H.stand(w, STAND_MS); const a = await w.call('POST', PRESS); H.go(91_900); return { stood: !H.planted(), press: said14(a), open: w.eng._resetCreditTries.get(w.A).outcome === null, other: await other() }; } finally { H.off(); }
};
const h15 = await holdRun(engMod);
console.log(`    facts: ${JSON.stringify(h15)}`);
ok(h15.stood && h15.press[0] === 200 && h15.open && h15.other.ok === false && h15.other.why === 'hour-cap', 'one turn an hour allowed, the save stood 200 s, the attempt is open to the end of its last listen (91.9 s after the landing): another turn nobody typed is REFUSED — the press\'s hold stands', h15);
const h15x = await holdRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (t.hold && !t.charged) { try { spendGuard.renewHolds([t.hold]); } catch { } }\n', '', 'the hold lives from before the save'), 'rct-15-norenew'));
ok(h15x.stood && h15x.press[0] === 200 && h15x.open && h15x.other.ok === true, 'RED CONTROL (the hold lives from before the save): it ended while the attempt is open — one turn over the cap is let through — red', h15x);

console.log('⑯ (r15672 (3)(4)) the end of the wait: one more listen of 2 s, then «never sent»; a «sent» that comes after it');
const endRun = async (engine) => {
  const w = world({ engine, session: true }), H = inHand(), out = {};
  try {
    out.first = said14(await w.call('POST', PRESS)); const t = w.eng._resetCreditTries.get(w.A), key = keysOf(w)[0];
    H.go(RC.RESET_CREDIT_ACK_MS); H.run(RC.RESET_CREDIT_ACK_MS);   // the 90 s are over
    out.waits = H.waits(); out.atWait = t.outcome; out.during = said14(await w.call('POST', PRESS));
    H.go(2000); H.run(2000); out.atEnd = t.outcome; out.told = w.notices.filter((n) => /never sent the request/.test(n)).length; out.holds = w.eng.spendGuard.snapshot().holdsOpen; out.before = charges(w);
    H.go(5000); sentWord(w, key);   // the carrier's word, five seconds late
    out.sent = t.sentAt > 0; out.outcome = t.outcome; out.charged = t.charged; out.charges = charges(w);
    out.next = said14(await w.call('POST', PRESS)); out.verbs = w.verbs();
    return out;
  } finally { H.off(); }
};
const e16 = await endRun(engMod);
console.log(`    facts: ${JSON.stringify(e16)}`);
ok(e16.first[0] === 200 && e16.waits.join() === '90000,2000' && e16.atWait === null && e16.during[1] === 'in_flight' && e16.atEnd === 'not-sent' && e16.told === 1 && e16.holds === 0 && e16.before === 0, 'at the product\'s own wait: 90 s, then ONE more listen of 2 s (a press inside it is still 409 in_flight), then «never sent» — told once, the hold given back, nothing charged', e16);
ok(e16.sent && e16.outcome === null && e16.charged === true && e16.charges === 1 && e16.next[0] === 429 && e16.next[1] === 'cooldown' && e16.verbs === 1, 'the carrier\'s «sent» that comes after the listen ended OPENS the attempt again: sent, charged once, the ten minutes run — the next press is 429 cooldown, no second key', e16);
const e16l = await endRun(MUT.load('src/server/usage-pool-engine.js', NO_LISTEN(ESRC), 'rct-16-nolisten'));
ok(e16l.waits.join() === '90000' && e16l.atWait === 'not-sent', 'RED CONTROL (no last listen): «never sent» is stamped at the 90 s, whatever waits unread in the pipe — red', e16l);
const e16s = await endRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, "    if (t.outcome === 'not-sent') { console.log(", '    if (false) { console.log(', 'a late «sent» opens nothing'), 'rct-16-noreopen'));
ok(e16s.atEnd === 'not-sent' && e16s.outcome === 'not-sent' && e16s.next[0] === 200 && e16s.verbs === 2, 'RED CONTROL (a late «sent» opens nothing): the next press is let through over a request that went out — a SECOND KEY — red', e16s);

console.log('⑰ (r15672 (4)) a press whose save FAILS while an earlier attempt is still open: the earlier one is back, its timer runs, the next press goes');
const failRun = async (engine) => {
  const w = world({ engine, session: true }), H = inHand(), out = {};
  const nowS = Math.floor(Date.now() / 1000);
  const reading = () => quiet(() => w.eng.recordCodexQuotaSignal(w.session, { type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 100, window_minutes: 10080, resets_at: nowS + 3 * 86400 }, secondary: null } }));
  try {
    reading(); H.go(1000);
    out.first = said14(await w.call('POST', PRESS)); H.go(1000); sentWord(w, keysOf(w)[0]);
    const prev = w.eng._resetCreditTries.get(w.A);
    H.go(RC.RESET_CREDIT_FLOOR_MS + 60_000); reading();   // eleven minutes on, its own timer not run yet: a reading says it did not land — the next press is let in over a record with no outcome
    out.scene = [prev.outcome, prev.settled && prev.settled.how, !!prev.timer && !H.isEnded(prev.timer)];
    H.refuse(w, 'ENOSPC'); out.failed = said14(await w.call('POST', PRESS)); out.refused = !H.planted(); out.verbsFailed = w.verbs();
    out.back = w.eng._resetCreditTries.get(w.A) === prev; out.timer = !!prev.timer && !H.isEnded(prev.timer); out.holds = w.eng.spendGuard.snapshot().holdsOpen;
    H.go(3_600_000); out.next = said14(await w.call('POST', PRESS)); out.verbs = w.verbs(); out.replaced = H.isEnded(prev.timer);   // an hour later, the disk good again
    return out;
  } finally { H.off(); }
};
const f17 = await failRun(engMod);
console.log(`    facts: ${JSON.stringify(f17)}`);
ok(f17.first[0] === 200 && f17.scene.join() === ',not-landed,true' && f17.refused && f17.failed[0] === 409 && f17.failed[1] === 'attempts_unwritten' && f17.verbsFailed === 1 && f17.back && f17.timer && f17.holds === 0, 'the disk is full at the second press: 409 attempts_unwritten, nothing sent, its hold given back — the earlier attempt is back in its place and its own timer still runs', f17);
ok(f17.next[0] === 200 && f17.verbs === 2 && f17.replaced, '…and the next press, the disk good again, GOES (the failed one holds nobody) — only now the earlier attempt\'s timer is ended', f17);
const BACK = '    if (prev) _resetCreditTries.set(key, prev); else _resetCreditTries.delete(key);\n';
const f17d = await failRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, BACK, '    _resetCreditTries.delete(key);\n', 'the earlier attempt forgotten'), 'rct-17-forgot'));
ok(!f17d.back, 'RED CONTROL (the failed press only removed): the earlier attempt is FORGOTTEN — red', f17d);
const f17k = await failRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, BACK, '', 'the failed attempt left in place'), 'rct-17-left'));
ok(!f17k.back && f17k.next[0] === 409 && f17k.next[1] === 'in_flight', 'RED CONTROL (the failed attempt left in place): «its save is out» for ever — an hour later the next press is still 409 in_flight — red', f17k);
const f17t = await failRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  if (!persistResetCreditTries()) {\n    if (prev)', '  try { clearTimeout(prev && prev.timer); } catch { }\n  if (!persistResetCreditTries()) {\n    if (prev)', 'the earlier timer ended before the save'), 'rct-17-timer'));
ok(f17t.back && !f17t.timer, 'RED CONTROL (the earlier attempt\'s timer ended before the save): it is back with nobody to end it — red', f17t);

console.log('⑱ (r15672 (4)) a read-first press a restart revived: its wait is armed even when its save fails');
const revivedRun = async (engine) => {
  const w0 = world({ engine });
  fs.writeFileSync(w0.file, JSON.stringify({ v: 1, at: Date.now(), tries: [{ key: w0.A, at: Date.now() - 30e3, sentAt: 0, sid: 'cx1', via: 'session', origin: 'user', resetsAtSec: 0, idempotencyKey: 'k-rev-1', identity: { key: w0.A, name: 'Cx Held' }, charged: false, outcome: null, reportsSent: true, readFirst: true }] }));
  const w = world({ engine, root: w0.root, session: true }), H = inHand(), out = {};
  try {
    const t = w.eng._resetCreditTries.get(w.A), from = H.since(); out.revived = [t.outcome, t.sentGuessed];
    H.refuse(w, 'EIO');
    quiet(() => w.eng.recordCodexQuotaSignal(w.session, { type: 'rate_limits_updated', beforeReset: true, idempotencyKey: 'k-rev-1', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 100, window_minutes: 10080, resets_at: Math.floor(Date.now() / 1000) + 3 * 86400 }, secondary: null } }));   // the wrapper's read before its consume reaches the new hub
    out.refused = !H.planted(); out.open = t.outcome === null && !t.sentAt; out.landing = t.landing; out.go = w.wrote.filter((x) => /"codex-reset-credit-go"/.test(x) && JSON.parse(x).go === true).length;
    H.go(RC.RESET_CREDIT_ACK_MS); H.run(RC.RESET_CREDIT_ACK_MS, from); H.go(2000); H.run(2000, from); out.waits = H.waits(from); out.outcome = t.outcome;   // no word ever comes
    H.go(86_400_000); out.next = await look(w);
    return out;
  } finally { H.off(); }
};
const r18 = await revivedRun(engMod);
console.log(`    facts: ${JSON.stringify(r18)}`);
ok(r18.revived.join() === 'unknown,true' && r18.refused && r18.open && r18.landing === false && r18.go === 1 && r18.waits.join() === '90000,2000' && r18.outcome === 'unknown' && r18.next === 'unsettled', 'the save of the re-opened press fails (EIO): its go is saved and written all the same, its wait and its last listen are armed, and the silence after it ends the wait («it may have gone out», r15736) — a press the next day reads the account first', r18);
const r18x = await revivedRun(MUT.load('src/server/usage-pool-engine.js', anchored(ESRC, '  t.landing = true;\n  persistResetCreditTries();\n  armResetCreditWait(t);', '  t.landing = true;\n  if (persistResetCreditTries()) armResetCreditWait(t);', 'armed only by a save that landed'), 'rct-18-landed'));
ok(r18x.refused && r18x.landing === true && r18x.waits.length === 0 && r18x.next === 'in_flight', 'RED CONTROL (armed only by a save that landed): the attempt is held «in flight» with no timer — a day later the next press is still refused — red', r18x);

// ── THE GO, AND THE SILENCE AFTER IT (2026-12-22, 主开发 r15736 — MONEY). Silence BEFORE the carrier was free to send is ⑯'s «never sent»: free.
//    Silence AFTER it is a request that may have gone out: charged once, ten minutes held, then held until a reading settles it — a press that
//    reads first gets its go with the verdict (or with a read that failed), one that reads nothing with the verb itself, the automatic one too
const ENG = 'src/server/usage-pool-engine.js';
/** what the wrapper of one conversation says on its stdout; `R` = the account's window as every reading here states it */
const door = (w, s = w.session, R = Math.floor(Date.now() / 1000) + 3 * 86400) => {
  const say = (p) => quiet(() => w.eng.recordCodexQuotaSignal(s, p));
  const reading = (count, more) => ({ type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: count }, rateLimits: { primary: { used_percent: 100, window_minutes: 10080, resets_at: R }, secondary: null }, ...more });
  return { R, read: (count = 2) => say(reading(count)), push: (key, count = 2) => say(reading(count, { beforeReset: true, idempotencyKey: key })), fail: (key) => say({ type: 'rate_limits_updated', onDemand: true, error: 'stand-in: no answer', beforeReset: true, idempotencyKey: key }),
    ask: (key) => say({ type: 'rate_limits_updated', onDemand: true, error: 'stand-in: no answer', beforeReset: true, idempotencyKey: key, asks: true }),   // (r15989) the same from a wrapper that waits for this hub's yes
    answer: (key, a) => say({ type: 'reset_credit_result', idempotencyKey: key, ...a }), wall: (at) => say({ type: 'task_failed', codexErrorInfo: 'usage_limit_reached', resetsAt: at }) };
};
const goesOf = (w) => w.wrote.filter((x) => /"codex-reset-credit-go"/.test(x)).map((x) => JSON.parse(x).go);
const yesOf = (w) => goesOf(w).filter((g) => g === true).length;
const nothingSent = (why) => ({ skipped: true, sent: false, why });   // what a wrapper says when it held its request back
const onFile = (w) => { try { return JSON.parse(fs.readFileSync(w.file, 'utf8')).tries.find((x) => x.key === w.A) || null; } catch { return null; } };
const silence = (H) => { H.go(RC.RESET_CREDIT_ACK_MS); H.run(RC.RESET_CREDIT_ACK_MS); H.go(2000); H.run(2000); };   // the wait and its last listen end with no word
const MAYBE = /^Reset credit on Cx Held — the conversation was told to send the request and said nothing more; it may have been spent\. A new press can go at .+ at the earliest, and only after a reading of this account has settled it \(⟳ in the usage menu, or the account's next turn\)\.$/;
const TOLD_LINE = "  if (!t.reportsSent || t.goAt) return onResetCreditUnknown(t);";
const engFree = MUT.load(ENG, anchored(ESRC, TOLD_LINE, '  if (!t.reportsSent) return onResetCreditUnknown(t);', 'silence after the go is «never sent» (as before)'), 'rct-19-free');

console.log('⑲ (r15736 (1)) silence AFTER the go: charged once, ten minutes held, then held until a reading — three carriers');
const goRun = async (engine, how) => {
  const w = world({ engine, session: true, readsFirst: how !== 'verb' }), H = inHand(), D = door(w), out = {};
  const write = w.session.pty.write; w.session.pty.write = (x) => { if (/"codex-reset-credit-go"/.test(x) && out.diskAtGo === undefined) { const r = onFile(w); out.diskAtGo = !!(r && r.goAt); } return write(x); };   // is the go on disk when it is written?
  try {
    D.read(); H.go(1000);
    out.press = said14(await w.call('POST', PRESS)); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A);
    H.go(1000); if (how === 'go') D.push(key); if (how === 'failed') D.fail(key); if (how === 'asked') D.ask(key);
    out.goes = goesOf(w).join(); out.file = !!(onFile(w) || {}).goAt; out.open = t.outcome === null && !t.sentAt;
    silence(H);
    out.outcome = t.outcome; out.told = w.notices.filter((n) => MAYBE.test(n)).length; out.when = w.notices.some((n) => MAYBE.test(n) && n.includes(` at ${OF.when(t.sentAt + RC.RESET_CREDIT_FLOOR_MS)} at `)); out.nothing = w.notices.filter((n) => /nothing was spent/.test(n)).length; out.sentSaid = w.notices.filter((n) => /it was sent on the count the dialog showed/.test(n)).length; out.charges = charges(w); out.holds = w.eng.spendGuard.snapshot().holdsOpen;
    out.next = said14(await w.call('POST', PRESS)); out.verbs = w.verbs();   // the button the sentence stands beside
    if (out.verbs > 1) return out;   // (a red copy: the second key is out)
    D.push(key); out.pushed = [goesOf(w).join('/'), t.outcome];   // the same read again, after the silence closed the attempt
    H.go(RC.RESET_CREDIT_FLOOR_MS); out.later = await look(w);
    D.read(); out.settled = t.settled && t.settled.how; H.go(1000); out.after = said14(await w.call('POST', PRESS)); out.verbsAfter = w.verbs();
    return out;
  } finally { H.off(); }
};
const held19 = (g, goes) => g.press[0] === 200 && g.goes === goes && g.file && g.open && g.outcome === 'unknown' && g.told === 1 && g.when && g.nothing === 0 && g.charges === 1 && g.holds === 0 && g.next[0] === 429 && g.next[1] === 'cooldown' && g.verbs === 1;
const free19 = (g) => g.outcome === 'not-sent' && g.nothing === 1 && g.next[0] === 200 && g.verbs === 2;
const g19 = { go: await goRun(engMod, 'go'), asked: await goRun(engMod, 'asked'), failed: await goRun(engMod, 'failed'), verb: await goRun(engMod, 'verb') };
console.log(`    facts: ${JSON.stringify(g19)}`);
ok(held19(g19.go, 'true') && g19.go.diskAtGo === true, 'the verdict on its read (go:true, on disk BEFORE it is written), then silence: «it may have been spent» once, charged once, the next press is 429 cooldown — ONE verb', g19.go);
ok(held19(g19.failed, '') && held19(g19.verb, ''), 'the same for a read that FAILED (that wrapper goes on by itself: no go is written, its instant is on disk) and for a wrapper that reads nothing first (the verb is its go)', { failed: g19.failed, verb: g19.verb });
ok(Object.values(g19).every((g) => g.later === 'unsettled' && g.settled === 'not-landed' && g.after[0] === 200 && g.verbsAfter === 2), '…past the ten minutes a press must read the account first; the reading that shows two credits still there frees it, and the next press goes — never a dead end', g19);
ok(held19(g19.asked, 'true') && g19.asked.diskAtGo === true && g19.asked.sentSaid === 0, '(r15989) …and for a read that failed in a wrapper that ASKS: it is told yes (on disk first), the silence holds the account the same — and «it was sent» is not said of a request nobody saw leave', g19.asked);
ok(g19.go.pushed.join() === 'true/false,unknown', 'the same read said again after the silence closed the attempt is told NO: the yes was given', g19.go);
const x19 = { go: await goRun(engFree, 'go'), asked: await goRun(engFree, 'asked'), failed: await goRun(engFree, 'failed'), verb: await goRun(engFree, 'verb') };
ok(Object.values(x19).every(free19), 'RED CONTROL (silence after the go is «never sent», as before): told «nothing was spent», the next press is let through — a SECOND KEY, on all four — red', x19);
const x19f = await goRun(MUT.load(ENG, anchored(ESRC, '  if (!asks) { if (!stampResetCreditGo(t)) t.goAt = Date.now(); return; }', '  if (!asks) return;', 'a failed read notes no go'), 'rct-19-failed'), 'failed');
ok(free19(x19f), 'RED CONTROL (a read that failed notes no go): its wrapper consumes by itself and the next press is free — red', x19f);
const x19v = await goRun(MUT.load(ENG, anchored(ESRC, ', readFirst: rf, goes: !rf }))) {', ', readFirst: rf }))) {', 'the verb is no go'), 'rct-19-verb'), 'verb');
ok(free19(x19v), 'RED CONTROL (the verb of a press that reads nothing first is no go): the next press is free — red', x19v);
const x19d = await goRun(MUT.load(ENG, anchored(ESRC, '  t.goAt = Date.now();\n  if (persistResetCreditTries()) return true;\n', '  t.goAt = Date.now();\n  return true;\n', 'the go in memory only'), 'rct-19-disk'), 'go');
ok(x19d.diskAtGo === false, 'RED CONTROL (the go in memory only): the wrapper is told to send while the disk says it never was — red', x19d);

// B-574d: from here on minutes pass on a leg's own clock between two turns nobody typed, in one turn of the loop: no write of the spend ledger could land there. SO NOTHING
// BELOW PROVES THE ORDER «the booking on disk, then the turn» (主开发 r16751) — for the automatic rung and the press that is test-spend-ledger-producers ② and test-spend-ledger-slots;
// for the other producers test-spend-held-lift §13, test-pool-fallback-press, test-bound-move-goes-on ⑯, test-pool-auto-bound
landAtOnce();
console.log('⑳ (r15736 (1)) THE AUTOMATIC RUNG in a pool, its carrier silent: one account\'s credit is held, no conversation is');
const poolRun = async (engine, { late = false, keyed = true } = {}) => {
  const arms = [], w = world({ engine, session: true, mode: 'auto', warm: true, pool: true, arms, keyed }), H = inHand(), out = {};
  const D1 = door(w), D2 = door(w, w.sessions.get('cx2')), at = () => (w.wam.poolCurrent(w.P) === w.A ? 'A' : 'B'), W = Math.floor(Date.now() / 1000) + 7200;
  try {
    quiet(() => w.eng.recordCodexQuotaSignal(w.session, { type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 50, window_minutes: 10080, resets_at: W + 86400 }, secondary: null } })); H.go(1000);
    D1.wall(W); D2.wall(W); const t = w.eng._resetCreditTries.get(w.A);
    out.pressed = [w.verbs(), at(), t.origin, [...t.followers.keys()].join()];   // cx1 leads, cx2 follows, the pool waits for the credit
    silence(H); out.silent = [t.outcome, at(), t.followers.size]; out.told = w.notices.filter((n) => (keyed ? MAYBE : CANNOT).test(n)).length; out.armed = ['cx1', 'cx2'].every((s) => arms.includes(s));
    if (late) { const n = arms.length; D1.answer(keysOf(w)[0], { outcome: 'nothingToReset', attempts: 1 }); out.walkedAgain = arms.length - n; return out; }
    H.go(5 * 60_000); quiet(() => w.wam.setPoolTarget(w.P, w.A));   // somebody put the pool back on it, and it meets its NEXT limit inside the hold
    D2.wall(W + 1800); out.next = [w.verbs(), at()];
    return out;
  } finally { H.off(); }
};
const CANNOT = /cannot say whether it sent the request; it may have been spent/;
const p20 = await poolRun(engMod);
console.log(`    facts: ${JSON.stringify(p20)}`);
ok(p20.pressed.join('|') === '1|A|auto|cx2' && p20.silent.join('|') === 'unknown|B|0' && p20.armed, 'at the wall one conversation presses and the other follows; after the silence BOTH go on: the pool moves to its other member, nobody waits for the held credit', p20);
ok(p20.next.join('|') === '1|B', 'the next limit event of that account inside the hold presses NOTHING (one verb still) and the pool goes on elsewhere again', p20);
const x20 = await poolRun(engFree);
ok(x20.silent[0] === 'not-sent' && x20.next[0] === 2, 'RED CONTROL (silence after the go is «never sent»): the next limit event presses AGAIN with nobody at the page — red', x20);
const x20w = await poolRun(MUT.load(ENG, anchored(ESRC, "  settleResetCreditTry(t, 'unknown', { failed: true });\n  const leader = t.sid ? activeSessions.get(t.sid) : null;\n", "  t.outcome = 'unknown'; t.outcomeAt = Date.now(); persistResetCreditTries();\n  const leader = null;\n", 'the hold keeps the conversations too'), 'rct-20-waits'));
ok(x20w.silent.join('|') === 'unknown|A|1', 'RED CONTROL (the hold keeps the conversations too): the pool stays on the held account and the follower waits — red', x20w);
const l20 = await poolRun(engMod, { late: true });
const x20l = await poolRun(MUT.load(ENG, anchored(ESRC, " || (tryRec.outcome === 'unknown' && !tryRec.revivedAt)));", '));', 'the silence\'s walk not known'), 'rct-20-twice'), { late: true });
ok(l20.walkedAgain === 0 && x20l.walkedAgain > 0, 'an answer that comes after the silence («nothing to reset») does not walk the conversations down their ladder a second time — RED CONTROL: the silence\'s walk not known, it does', { real: l20, red: x20l });
const k20 = await poolRun(engMod, { keyed: false });
ok(p20.told === 1 && k20.silent[0] === 'unknown' && k20.told === 1, '…and the person is TOLD, with nobody at the page (r15968 (c)): once, whichever the wrapper — one that says when it sends and fell silent after its go, one that cannot say', { told: p20.told, older: k20 });
const x20c = { now: await poolRun(MUT.load(ENG, anchored(ESRC, '  tellPress(`codex-reset-unknown-', "  if (t.origin === 'user') tellPress(`codex-reset-unknown-", 'the automatic one in the journal alone'), 'rct-20-journal')) };
ok(x20c.now.silent[0] === 'unknown' && x20c.now.told === 0, 'RED CONTROL (the automatic one in the journal alone, as before): a credit may have been spent and nobody is told — red', x20c.now);

console.log('㉑ (r15736 (3)) A RESTART in between, read on the file as the last life left it');
const lifeRun = async (engine) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0]; H.go(1000); D.push(key);
    const r = onFile(w) || {}; out.file = [r.outcome, r.sentAt, r.goAt > r.at]; out.goes = goesOf(w).length;
    H.go(30_000); const v = world({ engine, root: w.root, session: true }), t = v.eng._resetCreditTries.get(v.A);
    out.back = [t.outcome, t.sentGuessed === true, t.charged]; out.from = t.sentAt === r.goAt;
    door(v, v.session, D.R).push(key);   // the stream says the read again, stamped at its arrival — thirty seconds after the go
    out.again = [t.outcome, goesOf(v).join('/'), t.settled ? t.settled.how : null];
    H.go(RC.RESET_CREDIT_FLOOR_MS); out.later = await look(v);
    door(v, v.session, D.R).read(); out.settled = t.settled && t.settled.how; H.go(1000); out.next = said14(await v.call('POST', PRESS));
    return out;
  } finally { H.off(); }
};
const f21 = await lifeRun(engMod);
console.log(`    facts: ${JSON.stringify(f21)}`);
ok(f21.file.join() === ',0,true' && f21.goes === 1 && f21.back.join() === 'unknown,true,true' && f21.from, 'the file holds the go\'s instant with an attempt nobody ended; the next life takes it as «may have gone out» FROM ITS GO, charged', f21);
ok(f21.again.join() === 'unknown,,' && f21.later === 'unsettled' && f21.settled === 'not-landed' && f21.next[0] === 200, 'the read of the last life said again opens nothing, gets no second go and settles nothing (it was taken before the go); past the ten minutes the account is still held, and a reading taken NOW settles it', f21);
const x21o = await lifeRun(MUT.load(ENG, anchored(ESRC, '  if (t.goAt) { console.log(`[reset-credit] ${sid}: the read before the consume for the press revived', '  if (false) { console.log(`[reset-credit] ${sid}: the read before the consume for the press revived', 'its go is not asked'), 'rct-21-reopen'));
ok(x21o.again[0] === null && x21o.again[1] === 'false', 'RED CONTROL (the go on file not asked): the attempt is opened again though its request may have left — red (a second yes it does not get: the yes is given once, ㉕c)', x21o);
const x21s = await lifeRun(MUT.load(ENG, anchored(ESRC, 't.sentAt = Number(t.sentAt) || resetCredit.goneFrom(t);', 't.sentAt = Number(t.sentAt) || Number(t.at);', 'counted from the press'), 'rct-21-press'));
ok(!x21s.from && x21s.again[2] === 'not-landed' && x21s.later === 'free', 'RED CONTROL (counted from the press): the read taken before the go settles the request that followed it — the account is free over it — red', x21s);
const x21c = await lifeRun(MUT.load(ENG, anchored(ESRC, '      if (g && Number(g.goAt) > 0 && now >= Number(g.goAt)) now = Number(g.goAt) - 1;\n', '', 'stamped at its arrival'), 'rct-21-arrival'));
ok(x21c.again[2] === 'not-landed' && x21c.later === 'free', 'RED CONTROL (that read stamped at its arrival): it settles the request too — red', x21c);
const x21f = await lifeRun(MUT.load(ENG, anchored(ESRC, '...(goAt ? { goAt } : {}), ...(skipWhy', '...(skipWhy', 'the go not on the file'), 'rct-21-nofile'));
ok(x21f.file[2] === false && x21f.again[1] === 'true', 'RED CONTROL (the go not on the file): the next life opens the attempt again and gives a second go — red', x21f);

console.log('㉒ (r15736 (3)) the chain: a newer record a file brings back stands in front of an attempt still open, or sent a moment ago');
const chainRun = async (engine, sent) => {
  const G = await heldWorld(engine, { opts: { session: true, todos: { add: () => ({ id: 'ut-22' }) } } }), w = G.w, now = Date.now();
  // PLACED, as H4 does: this life's attempt in memory; the file that reads again names a NEWER one that ended free
  fs.writeFileSync(w.file, JSON.stringify({ v: 1, at: now, tries: [{ key: w.A, at: now - 1000, sentAt: 0, sid: 'cx1', via: 'session', origin: 'user', resetsAtSec: 0, idempotencyKey: 'k-newer', identity: { key: w.A, name: 'Cx Held' }, charged: false, reportsSent: true, outcome: 'error', outcomeAt: now - 1000 }] }));
  w.eng._resetCreditTries.set(w.A, { key: w.A, at: now - 5000, sentAt: sent ? now - 4000 : 0, sid: 'cx1', via: 'session', origin: 'user', resetsAtSec: 0, idempotencyKey: 'k-mine', identity: { key: w.A, name: 'Cx Held' }, charged: sent, reportsSent: true, outcome: null, followers: new Map(), timer: null, ackTimer: null, hold: null, prior: null });
  await w.call('POST', PRESS); await settle(w);   // refused while held; its read again brings the file's record in front
  const h = w.eng._resetCreditTries.get(w.A);
  return { chain: [h.idempotencyKey, h.prior && h.prior.idempotencyKey].join(), next: said14(await w.call('POST', PRESS)), verbs: w.verbs() };
};
const c22 = { open: await chainRun(engMod, false), sent: await chainRun(engMod, true) };
console.log(`    facts: ${JSON.stringify(c22)}`);
ok(c22.open.chain === 'k-newer,k-mine' && c22.open.next[0] === 409 && c22.open.next[1] === 'in_flight' && c22.sent.chain === 'k-newer,k-mine' && c22.sent.next[0] === 429 && c22.sent.next[1] === 'cooldown' && c22.open.verbs + c22.sent.verbs === 0, 'the attempts behind the newest are asked too: 409 in_flight over the open one, 429 cooldown over the one sent four seconds ago — nothing sent', c22);
const noWalk = MUT.write('src/reset-credit.js', anchored(anchored(PSRC, "  const openBehind = behind('in_flight'); if (openBehind) return openBehind; // (r15736) the open one first, wherever it sits\n", '', 'the open one behind not asked'), "  const sentBehind = behind('cooldown'); if (sentBehind) return sentBehind;\n", '', 'the sent one behind not asked'), 'rct-22-pure');
const engNoWalk = MUT.load(ENG, anchored(ESRC, "const resetCredit = require('../reset-credit.js');", `const resetCredit = require(${JSON.stringify(noWalk)});`, 'the newest alone'), 'rct-22-newest');
const x22 = { open: await chainRun(engNoWalk, false), sent: await chainRun(engNoWalk, true) };
ok(x22.open.next[0] === 200 && x22.sent.next[0] === 200, 'RED CONTROL (the newest record alone): a free one in front lets the press through over both — a SECOND KEY each — red', x22);

console.log('㉓ (r15736 (2)) no go to a read asked for an attempt already closed: the read comes after «never sent»');
const closedRun = async (engine, failed = null) => {   // `failed`: that read FAILED — 'fail' an older wrapper's, 'ask' one that waits for the yes
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  try { D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A); silence(H); out.outcome = t.outcome; H.go(5000); if (failed) D[failed](key); else D.push(key); out.goes = goesOf(w).join(); out.why = w.wrote.filter((x) => /-go"/.test(x)).map((x) => JSON.parse(x).why).join(); out.still = t.outcome; if (failed) { out.told = w.notices.filter((n) => /it was sent on the count the dialog showed/.test(n)).length; out.next = await look(w); const n = w.notices.length; D.answer(key, nothingSent(failed === 'ask' ? 'closed' : 'read-late')); out.last = t.outcome; out.after = w.notices.length - n; } return out; } finally { H.off(); }
};
const c23 = await closedRun(engMod);
ok(c23.outcome === 'not-sent' && c23.goes === 'false' && c23.why === 'closed' && c23.still === 'not-sent', 'the wait ended with no read and no word: «never sent», the account free — the read that comes five seconds later is told NO (the person may have pressed again)', c23);
const x23 = await closedRun(MUT.load(ENG, anchored(ESRC, '  if (!t || t.sentAt || t.outcome || given || other) {', '  if (!t || given || other) {', 'a closed attempt judged'), 'rct-23-closed'));
ok(x23.goes === 'true', 'RED CONTROL (a closed attempt judged like an open one): it is told to send after the person read «nothing was spent» — red', x23);
const c23f = await closedRun(engMod, 'fail'), c23a = await closedRun(engMod, 'ask');
ok(c23f.outcome === 'not-sent' && c23f.goes === '' && c23f.still === 'not-sent' && c23f.told === 0 && c23f.next === 'free' && c23f.last === 'not-sent' && c23f.after === 0, '(r15968) the same for a read that FAILED so late: no go stands, nobody is told «it was sent», and the wrapper\'s own «too late, I sent nothing» changes nothing and says nothing (that wrapper holding its request back: test-reset-credit-ui §4b)', c23f);
ok(c23a.outcome === 'not-sent' && c23a.goes === 'false' && c23a.why === 'closed' && c23a.still === 'not-sent' && c23a.told === 0 && c23a.next === 'free' && c23a.last === 'not-sent' && c23a.after === 0, '(r15989 (a)) …and from a wrapper that ASKS: a closed attempt gets no yes — told NO, «closed»; nobody reads «it was sent», its «nothing sent» changes nothing and says nothing', c23a);
const x23f = await closedRun(MUT.load(ENG, anchored(ESRC, '  if (!t || t.sentAt || t.outcome || given || other) {', '  if (!t || given || other) {', 'a closed attempt judged'), 'rct-23-failed'), 'fail');
ok(x23f.told === 1, 'RED CONTROL (a closed attempt judged like an open one): «it was sent on the count the dialog showed» after «nothing was spent» — red', x23f);

console.log('㉔ (r15736 (1)) the carrier\'s own later word stands over the silence: «sent», «not sent after all», an answer');
const wordRun = async (engine, word) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A); H.go(1000); D.push(key); silence(H);
    const n = w.notices.length;
    if (word === 'sent' || word === 'landed, sent') { H.go(60_000); D.read(word === 'sent' ? 2 : 1); out.settled = t.settled && t.settled.how; H.go(60_000); sentWord(w, key); out.next = said14(await w.call('POST', PRESS)); H.go(RC.RESET_CREDIT_FLOOR_MS + 1000); }   // a reading said «not landed» — and THEN it went out
    if (word === 'unanswered') { H.go(60_000); D.read(); out.settled = t.settled && t.settled.how; H.go(60_000); D.answer(key, { error: 'account/rateLimitResetCredit/consume timed out after 20000ms', attempts: 2, sent: true }); H.go(RC.RESET_CREDIT_FLOOR_MS + 1000); }
    if (word === 'skipped') { H.go(1000); D.answer(key, { skipped: true, sent: false, why: 'no-verdict' }); }
    if (word === 'nothing') { H.go(1000); D.answer(key, { outcome: 'nothingToReset', attempts: 1 }); }
    if (word === 'sent, nothing') { H.go(1000); sentWord(w, key); H.go(1000); D.answer(key, { outcome: 'nothingToReset', attempts: 1 }); }   // both late words, in their order
    out.outcome = t.outcome; out.look = await look(w); out.told = w.notices.length - n; out.charges = charges(w);
    return out;
  } finally { H.off(); }
};
const w24 = { sent: await wordRun(engMod, 'sent'), both: await wordRun(engMod, 'sent, nothing'), skipped: await wordRun(engMod, 'skipped'), nothing: await wordRun(engMod, 'nothing'), landed: await wordRun(engMod, 'landed, sent'), late: await wordRun(engMod, 'unanswered') };
console.log(`    facts: ${JSON.stringify(w24)}`);
ok(w24.sent.settled === 'not-landed' && w24.sent.next[1] === 'cooldown' && w24.sent.look === 'unsettled' && w24.sent.charges === 1, 'a «sent» that comes AFTER the reading that had freed the account takes that verdict back: ten minutes from the send, then held until the next reading — charged once', w24.sent);
ok(w24.skipped.outcome === 'skipped' && w24.skipped.look === 'free' && w24.skipped.told === 1 && w24.nothing.outcome === 'nothingToReset' && w24.nothing.look === 'free' && w24.nothing.told === 1 && w24.both.outcome === 'nothingToReset' && w24.both.look === 'free' && w24.both.told === 1 && w24.both.charges === 1, '«I got no verdict in time and sent nothing», an answer «nothing to reset», and a late «sent» with that answer behind it: the account is free at once and the person who pressed is told', w24);
const x24 = await wordRun(MUT.load(ENG, anchored(ESRC, "  if (t.sentGuessed && proof === 'record' && t.settled && now >= (Number(t.settled.at) || 0)) {\n", '  if (false) {\n', 'the verdict stays'), 'rct-24-stays'), 'sent');
ok(x24.look === 'free', 'RED CONTROL (the verdict about the silence stays): the request went out and nothing holds the account past its ten minutes — red', x24);
const x24s = await wordRun(MUT.load(ENG, anchored(ESRC, 'if (tryRec && ans.sent === false && silentReadFirst(tryRec)) {', 'if (tryRec && ans.sent === false && revivedReadFirstWaiting(tryRec)) {', 'only a restart\'s guess'), 'rct-24-skipped'), 'skipped');
ok(x24s.look !== 'free' && x24s.told === 0, 'RED CONTROL (its «sent nothing» counts only after a restart): the account stays held over nothing — red', x24s);
const x24n = await wordRun(MUT.load(ENG, anchored(ESRC, "(tryRec.revivedAt || tryRec.sentGuessed || tryRec.outcome === 'unknown') && tryRec.origin", 'tryRec.revivedAt && tryRec.origin', 'whose press it was is lost'), 'rct-24-person'), 'nothing');
ok(x24n.told === 0, 'RED CONTROL (whose press it was is lost with the silence): the answer is told to nobody — red', x24n);
ok(w24.landed.settled === 'landed' && w24.landed.next[1] === 'cooldown' && w24.landed.outcome === 'unknown' && w24.landed.look === 'unsettled' && w24.landed.charges === 1, '(r15968 (g)) …and the same over a reading that had said «it DID land» (somebody else\'s credit): «landed» is taken back too', w24.landed);
const x24l = await wordRun(MUT.load(ENG, anchored(ESRC, "    if (t.settled.how === 'landed') { t.outcome = 'unknown'; t.outcomeAt = now; }\n", '', 'landed stays'), 'rct-24-landed'), 'landed, sent');
ok(x24l.look === 'free', 'RED CONTROL («landed» stays): the request that went out after it holds nothing past its ten minutes — red', x24l);
ok(w24.late.settled === 'not-landed' && w24.late.outcome === 'unanswered' && w24.late.look === 'unsettled' && w24.late.charges === 1, '(r15968 (b)) a late «it went out, nobody answered» over a silence a reading had judged takes that verdict back: past the ten minutes the account still waits for a reading taken after it', w24.late);
const x24u = await wordRun(MUT.load(ENG, anchored(ESRC, '    tryRec.settled = null; persistResetCreditTries();\n  }\n  if (tryRec && ans.sent) noteResetCreditSent(', '  }\n  if (tryRec && ans.sent) noteResetCreditSent(', 'the verdict on the guess stays'), 'rct-24-late'), 'unanswered');
ok(x24u.look === 'free', 'RED CONTROL (the verdict on the guess stays): the account is free after ten minutes with no reading after the request — red', x24u);
// …and the word that waited in the wrapper's own file, read back at an attach: for a day after the go, never for good
const fileRun = async (engine, { count = 2, after = 60_000 } = {}) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A); H.go(1000); D.push(key); silence(H);
    H.go(60_000); D.read(count); out.settled = t.settled && t.settled.how; H.go(after);
    fs.writeFileSync(path.join(w.root, 'data', 'session-buffers', 'cx1.buf'), JSON.stringify({ timestamp: new Date(Date.now()).toISOString(), type: 'event_msg', payload: { type: 'reset_credit_sent', idempotencyKey: key, attempt: 1 } }) + '\n');
    H.go(1000); const r = quiet(() => w.eng.catchUpResetCreditFromBuffer(w.session, 'cx1')); out.fed = r ? r.fed.length : null; out.look = await look(w); return out;
  } finally { H.off(); }
};
const DAY = 24 * 3600e3, f24 = { free: await fileRun(engMod), landed: await fileRun(engMod, { count: 1 }), old: await fileRun(engMod, { after: DAY }) };
console.log(`    facts: ${JSON.stringify(f24)}`);
ok(f24.free.settled === 'not-landed' && f24.free.fed === 1 && f24.free.look === 'cooldown' && f24.landed.settled === 'landed' && f24.landed.fed === 1 && f24.landed.look === 'cooldown' && f24.old.settled === 'not-landed' && f24.old.fed === null, 'the «sent» that waited in the wrapper\'s file is read back over a judged silence, «not landed» or «landed» — and a day after the go that file is not read for it any more (r15968 (e))', f24);
const x24b = await fileRun(MUT.load(ENG, anchored(ESRC, '(!x.settled || (x.sentGuessed && Date.now() - (Number(x.sentAt) || Number(x.at) || 0) < RESET_CREDIT_TRIES_KEEP_MS))', '(!x.settled || x.sentGuessed)', 'no age bound'), 'rct-24-age'), { after: DAY });
ok(x24b.fed === 1, 'RED CONTROL (no age bound, as before): the file is read at every attach for good — red', x24b);
const x24r = await fileRun(MUT.load(ENG, anchored(ESRC, " || (x.outcome === 'reset' && x.sentGuessed)) && (!x.settled", ') && (!x.settled', 'a landed guess not asked'), 'rct-24-file'), { count: 1 });
ok(x24r.fed === null, 'RED CONTROL (a silence judged «landed» not asked for): the word in the file is never taken — red', x24r);

console.log('㉕ (r15736) a go that cannot be saved is not given; a go that cannot be handed over is taken back');
const badGo = async (engine, what) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  const write = w.session.pty.write; let gone = false; w.session.pty.write = (x) => { if (gone && /-go"/.test(x)) throw new Error('stand-in: the pty is gone'); return write(x); };
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A); H.go(1000);
    if (what === 'pty') gone = true; else H.refuse(w, 'ENOSPC');
    if (what === 'failed') D.fail(key); else if (what === 'asked') D.ask(key); else D.push(key); out.refused = !H.planted(); out.goes = goesOf(w).join(); out.file = !!(onFile(w) || {}).goAt; gone = false;
    out.mem = t.goAt > 0; if (what !== 'disk' && what !== 'asked') silence(H);
    out.outcome = t.outcome; out.told = w.notices.filter((n) => /^Reset credit not used on Cx Held — the reset-credit attempt could not be written to disk; nothing was sent and no credit was used/.test(n)).length; out.named = w.said.filter((x) => x && /^Reset credit not used on \{account\} — the reset-credit attempt could not be written/.test(x.key) && x.params.account === 'Cx Held').length; out.holds = w.eng.spendGuard.snapshot().holdsOpen; out.charges = charges(w);
    out.next = said14(await w.call('POST', PRESS)); return out;
  } finally { H.off(); }
};
const b25 = { disk: await badGo(engMod, 'disk'), asked: await badGo(engMod, 'asked'), pty: await badGo(engMod, 'pty'), failed: await badGo(engMod, 'failed') };
console.log(`    facts: ${JSON.stringify(b25)}`);
ok(b25.disk.refused && b25.disk.goes === 'false' && !b25.disk.file && b25.disk.outcome === 'skipped' && b25.disk.told === 1 && b25.disk.holds === 0 && b25.disk.charges === 0 && b25.disk.next[0] === 200, 'the disk is full when the go is to be saved: the wrapper is told NOT to send, the person reads that nothing was sent, the hold is given back, the next press goes', b25.disk);
ok(b25.pty.goes === '' && !b25.pty.file && b25.pty.outcome === 'not-sent' && b25.pty.charges === 0 && b25.pty.next[0] === 200, 'the conversation is gone when the go is to be handed over: no go stands on disk, and the silence that follows is «never sent»', b25.pty);
const x25d = await badGo(MUT.load(ENG, anchored(ESRC, '  const free = go && stampResetCreditGo(t);\n', '  const free = go && (stampResetCreditGo(t), true);\n', 'the save\'s answer not asked'), 'rct-25-disk'), 'disk');
ok(x25d.goes === 'true' && !x25d.file, 'RED CONTROL (the save\'s answer not asked): the wrapper sends while the disk knows of no go — a restart would give a second — red', x25d);
const x25p = await badGo(MUT.load(ENG, anchored(ESRC, " && free) takeBackResetCreditGo(t);\n}", " && free) { }\n}", 'the go stands'), 'rct-25-pty'), 'pty');
ok(x25p.outcome === 'unknown' && x25p.next[0] !== 200, 'RED CONTROL (the go stands though nobody got it): the account is held over a request that cannot have left — red', x25p);
ok(b25.disk.named === 1, '(r15968 (d)) …and that sentence names the account in every language (its key carries it)', b25.disk);
ok(b25.failed.refused && b25.failed.goes === '' && !b25.failed.file && b25.failed.mem && b25.failed.outcome === 'unknown' && b25.failed.next[1] === 'cooldown', '(r15968 (g)) a read that FAILED whose go cannot be saved: that wrapper asks nobody and sends, so the hub remembers it all the same — the silence is «it may have been spent», the next press waits', b25.failed);
ok(b25.asked.refused && b25.asked.goes === 'false' && !b25.asked.file && b25.asked.outcome === 'skipped' && b25.asked.told === 1 && b25.asked.holds === 0 && b25.asked.charges === 0 && b25.asked.next[0] === 200, '(r15989) …and a wrapper that asks after its failed read is told NO when the yes cannot be saved: nothing sent, said, the next press goes', b25.asked);
const x25f = await badGo(MUT.load(ENG, anchored(ESRC, '  if (!asks) { if (!stampResetCreditGo(t)) t.goAt = Date.now(); return; }', '  if (!asks) { stampResetCreditGo(t); return; }', 'only what the disk took'), 'rct-25-failed'), 'failed');
ok(x25f.outcome === 'not-sent' && x25f.next[0] === 200, 'RED CONTROL (only what the disk took): «never sent», and a SECOND KEY beside the request that went — red', x25f);

console.log('㉕b (r15968 (a)) the VERB that cannot be handed over: no request can follow it, whichever the wrapper');
const goneRun = async (engine, keyed) => {
  const w = world({ engine, session: true, mode: 'auto', warm: true, pool: true, keyed }), H = inHand(), D = door(w), W = Math.floor(Date.now() / 1000) + 7200, out = {};
  const write = w.session.pty.write; w.session.pty.write = (x) => { if (/"codex-reset-credit"/.test(x)) throw new Error('stand-in: the pty is gone'); return write(x); };
  try {
    quiet(() => w.eng.recordCodexQuotaSignal(w.session, { type: 'rate_limits_updated', onDemand: true, resetCredits: { availableCount: 2 }, rateLimits: { primary: { used_percent: 50, window_minutes: 10080, resets_at: W + 86400 }, secondary: null } })); H.go(1000);
    D.wall(W); const t = w.eng._resetCreditTries.get(w.A); out.opened = !!t && t.outcome === null && w.verbs() === 0; out.goAt = t ? t.goAt : null;
    silence(H); out.outcome = t && t.outcome; out.charges = charges(w); out.holds = w.eng.spendGuard.snapshot().holdsOpen; out.told = w.notices.filter((n) => MAYBE.test(n) || CANNOT.test(n)).length; return out;
  } finally { H.off(); }
};
const v25 = { says: await goneRun(engMod, true), older: await goneRun(engMod, false) };
console.log(`    facts: ${JSON.stringify(v25)}`);
ok(Object.values(v25).every((g) => g.opened && g.goAt === 0 && g.outcome === 'not-sent' && g.charges === 0 && g.holds === 0 && g.told === 0), 'the conversation is gone when the verb itself is handed over: the go is taken back and the silence ends «never sent», nothing charged — from a wrapper that says when it sends, and from an older one that cannot', v25);
const x25o = await goneRun(MUT.load(ENG, anchored(ESRC, '    if (opened) opened.reportsSent = true;', '    //', 'the older wrapper\'s silence not known'), 'rct-25-older'), false);
ok(x25o.outcome === 'unknown' && x25o.charges === 1, 'RED CONTROL (an older wrapper\'s silence taken for a request): charged and held over a verb nobody got — red', x25o);
const x25t = await goneRun(MUT.load(ENG, anchored(ESRC, '    takeBackResetCreditGo(opened); throw e;', '    throw e;', 'the verb\'s go stands'), 'rct-25-verb'), true);
ok(x25t.outcome === 'unknown' && x25t.charges === 1, 'RED CONTROL (the catch does not take the go back): the same over a wrapper that says when it sends — red', x25t);

console.log('㉕c (r15989 (a)) THE YES IS GIVEN ONCE: asked again for the same attempt it is no, and that asker\'s «nothing sent» is not the attempt\'s');
/** `count` = the credits the second asker's read shows (null: its read failed); `asker` = who asks again: the same conversation (its file read a second time, a second wrapper of it) or ANOTHER one, which asks FIRST */
const againRun = async (engine, { count = 0, asker = 'same' } = {}) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {};
  w.sessions.set('cx2', { ...w.session, _webuiId: 'cx2', backendSessionId: 'thread-2', name: 'cx-conv-2' });   // a second conversation on the same account
  const D2 = asker === 'other' ? door(w, w.sessions.get('cx2')) : D, two = (key) => { if (count === null) D2.ask(key); else D2.push(key, count); };
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const key = keysOf(w)[0], t = w.eng._resetCreditTries.get(w.A); H.go(1000);
    if (asker === 'other') { two(key); D2.answer(key, nothingSent('answered')); H.go(1000); }
    D.push(key); const first = t.goAt, n = w.notices.length; H.go(5000);
    if (asker === 'same') { two(key); D.answer(key, nothingSent('answered')); }   // …the count may have fallen BECAUSE of this very request
    out.goes = goesOf(w).join(); out.why = w.wrote.filter((x) => /-go"/.test(x)).map((x) => JSON.parse(x)).filter((x) => x.go === false).map((x) => x.why).join();
    out.open = t.outcome === null && !t.sentAt; out.stays = first > 0 && t.goAt === first && (onFile(w) || {}).goAt === first; out.told = w.notices.length - n; out.holds = w.eng.spendGuard.snapshot().holdsOpen; out.look = await look(w);
    silence(H); out.outcome = t.outcome; return out;
  } finally { H.off(); }
};
const stands = (a, goes) => a.goes === goes && a.why === 'answered' && a.open && a.stays && a.told === 0 && a.holds === 1 && /^(in_flight|no_credits)$/.test(a.look) && a.outcome === 'unknown';
const a25 = { fell: await againRun(engMod), same: await againRun(engMod, { count: 2 }), failed: await againRun(engMod, { count: null }), other: await againRun(engMod, { count: 2, asker: 'other' }) };
console.log(`    facts: ${JSON.stringify(a25)}`);
ok(stands(a25.fell, 'true,false') && stands(a25.same, 'true,false') && stands(a25.failed, 'true,false'), 'asked again — its count fallen, its count the same, its read failed — it is told NO, «answered»; the attempt keeps its go, its hold and its wait, nobody is told anything, and silence is still «it may have been spent»', a25);
ok(stands(a25.other, 'false,true'), 'ANOTHER conversation\'s wrapper that asks with this attempt\'s key gets no yes, though it asks first — and the attempt\'s own then gets its one', a25.other);
const ONCE = 'const given = !!t && (Number(t.goAt) > 0 || !!t.sentAt), other = !!(t && t.sid && session && t.sid !== session._webuiId);';
const engTwice = MUT.load(ENG, anchored(ESRC, ONCE, 'const given = false, other = false;', 'every ask judged anew'), 'rct-25-twice');
const x25a = { same: await againRun(engTwice, { count: 2 }), failed: await againRun(engTwice, { count: null }), other: await againRun(engTwice, { count: 2, asker: 'other' }) };
ok(x25a.same.goes === 'true,true' && x25a.failed.goes === 'true,true' && x25a.other.goes === 'true,true', 'RED CONTROL (every ask judged anew): two wrappers are told to send for one press — TWO YES, on all three — red', x25a);
const x25w = await againRun(MUT.load(ENG, anchored(ESRC, "  if (out === 'skipped' && tryRec && (ans.why === 'answered' || (session && tryRec.sid && tryRec.sid !== session._webuiId))) {\n", '  if (false) {\n', 'the second asker believed'), 'rct-25-believed'), { count: 2 });
ok(x25w.goes === 'true,false' && x25w.outcome === 'skipped' && x25w.look === 'free', 'RED CONTROL (the second asker\'s «nothing sent» believed): the account is free over the request the first one was told to send — red', x25w);

console.log('㉖ (r15736 (3)) the conversation is TERMINATED after its go: the account stays held, the helper\'s road too');
const endedRun = async (engine) => {
  const w = world({ engine, session: true, helper: { codexCmd: '/opt/stub/codex' } }), H = inHand(), D = door(w), out = {};
  w.wam._readAuthFor = () => ({ loggedIn: true });   // PLACED, as in H8: the account's own login is there
  const CRH = require(path.join(REPO, 'src/codex-reset-helper.js')), real = CRH.consumeResetCreditViaAppServer;
  let spawned = 0; CRH.consumeResetCreditViaAppServer = async () => { spawned++; return { ok: false, skipped: true, why: 'stand-in' }; };   // never a real CLI
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); const t = w.eng._resetCreditTries.get(w.A); H.go(1000); D.push(keysOf(w)[0]);
    w.sessions.delete('cx1'); silence(H); out.outcome = t.outcome; out.told = w.notices.filter((n) => MAYBE.test(n)).length;
    out.next = said14(await w.call('POST', PRESS)); await tick(); out.spawned = spawned; return out;
  } finally { H.off(); CRH.consumeResetCreditViaAppServer = real; }
};
const t26 = await endedRun(engMod);
ok(t26.outcome === 'unknown' && t26.told === 1 && t26.next[0] === 429 && t26.next[1] === 'cooldown' && t26.spawned === 0, 'no conversation is left to carry a press: the helper is not started either — 429 cooldown', t26);
const x26 = await endedRun(engFree);
ok(x26.outcome === 'not-sent' && x26.next[0] === 200 && x26.spawned === 1, 'RED CONTROL (silence after the go is «never sent»): the helper is started over a request that may have gone out — red', x26);

console.log('㉗ (r15968 (f)) TWO ACCOUNT RECORDS THAT SHARE ONE SIGN-IN: a press on the one over the other\'s unanswered request');
const twinRun = async (engine, { left = 1, dead = false } = {}) => {
  const R = Math.floor(Date.now() / 1000) + 3 * 86400, helper = { codexCmd: '/opt/stub/codex' }, w = world({ engine, session: true, twin: R, helper }), H = inHand(), D = door(w, w.session, R), out = {};
  const CRH = require(path.join(REPO, 'src/codex-reset-helper.js')), real = CRH.consumeResetCreditViaAppServer; let sent = 0;
  // never a real CLI: a stand-in that reads the one vendor account (its count now) and consumes only on a yes — or one that never starts
  CRH.consumeResetCreditViaAppServer = async ({ readFirst, onSent }) => {
    if (dead) return { ok: false, sent: false, answered: false, error: 'stand-in: it never started' };
    const go = await readFirst({ rateLimits: { primary: { used_percent: 100, window_minutes: 10080, resets_at: R }, secondary: null }, resetCredits: { availableCount: left } });
    if (!go) return { ok: false, skipped: true }; onSent(); sent++; return { ok: true, sent: true, answered: true, outcome: 'reset' };
  };
  try {
    const ids = w.locals.usageIdentityAccountIds(w.A); out.one = ids.includes(w.A) && ids.includes(w.T);   // the two rows ARE one sign-in here
    D.read(); H.go(1000); await w.call('POST', PRESS); const t = w.eng._resetCreditTries.get(w.A); H.go(1000); D.push(keysOf(w)[0]); silence(H); H.go(RC.RESET_CREDIT_FLOOR_MS);
    w.sessions.delete('cx1'); const n = w.notices.length;   // its conversation is ended: the helper carries the next press
    out.anew = 0; out.pages = 0; w.locals.codexReadingLanded = () => { out.anew++; }; { const nt = w.wam._notify; w.wam._notify = function () { if (out.anew) out.pages++; return nt.apply(this, arguments); }; }
    out.press = said14(await w.call('POST', PRESS, w.T)); await quietly(async () => { for (let i = 0; i < 6; i++) await tick(); });
    out.sent = sent; out.landed = w.notices.slice(n).filter((x) => /had already landed/.test(x)).length; out.first = t.settled ? t.settled.how : t.outcome;
    const seen = async () => { const g = await w.call('GET', {}, w.T); return (g.body && g.body.code) || (g.body && g.body.unsettled ? 'unsettled' : 'free'); };
    out.after = [await look(w), await seen()].join();
    if (!dead) return out;
    // …and a restart: the file names the first attempt twice (its own record, and behind the twin's); one reading settles the one attempt
    H.go(1000); const v = world({ engine, root: w.root, session: true, twin: R }); door(v, v.session, R).read();
    const named = []; for (const r of JSON.parse(fs.readFileSync(v.file, 'utf8')).tries) for (let x = r; x; x = x.prior) if (x.idempotencyKey === t.idempotencyKey) named.push(x.settled ? x.settled.how : null);
    out.named = named.join(); return out;
  } finally { H.off(); CRH.consumeResetCreditViaAppServer = real; }
};
const t27 = { landed: await twinRun(engMod), dead: await twinRun(engMod, { dead: true }) };
console.log(`    facts: ${JSON.stringify(t27)}`);
ok(t27.landed.one && t27.landed.press[0] === 200 && t27.landed.sent === 0 && t27.landed.first === 'landed' && t27.landed.landed === 1, 'the first request DID land (one credit is left): the read before the twin\'s press judges it, and the press sends nothing — «had already landed»', t27.landed);
ok(t27.dead.one && t27.dead.sent === 0 && t27.dead.after === 'unsettled,unsettled', 'a helper that never started leaves the first request unanswered, and it still holds BOTH records', t27.dead);
ok(t27.dead.named === 'not-landed,not-landed', '…across a restart too: the attempt the file names twice is ONE again, settled by one reading', t27.dead);
const ANEW = '    try { app.locals.codexReadingLanded?.(); accounts._notify?.(); } catch { }\n';
const used = await twinRun(engMod, { left: 2 }), blind = await twinRun(MUT.load(ENG, anchored(ESRC, ANEW, '', 'nothing read anew'), 'rct-27-anew'), { left: 2 });
ok(used.sent === 1 && used.anew === 1 && used.pages >= 1 && t27.landed.anew === 0, 'a stored reset that WAS used: the kept summary of the figures is dropped and every page is told, once; a press that sent nothing does neither', used);
ok(blind.sent === 1 && blind.anew === 0 && blind.pages === 0, 'RED CONTROL (nothing read anew): the row keeps its spent figures beside «the limit was reset» until the half minute is over', blind);
const engOwn = MUT.load(ENG, anchored(ESRC, 'prior: resetCredit.priorForPress(resetCreditTriesOf(key), clockOpts(now)) };', 'prior: resetCredit.priorForPress(prev, clockOpts(now)) };', 'its own record alone'), 'rct-27-own');
const x27 = { landed: await twinRun(engOwn), dead: await twinRun(engOwn, { dead: true }) };
ok(x27.landed.one && x27.landed.sent === 1 && x27.dead.after === 'free,free', 'RED CONTROL (its own record alone, as before): the twin\'s press sends a SECOND request to the same vendor account, and a helper that never started frees both — red', x27);
const x27j = await twinRun(MUT.load(ENG, anchored(ESRC, '  oneRecordAnAttempt();\n', '', 'read back as two'), 'rct-27-two'), { dead: true });
ok(x27j.named !== 'not-landed,not-landed' && x27j.named.includes('not-landed'), 'RED CONTROL (read back as two): the reading settles the one and leaves the other holding — red', x27j);

console.log('㉘ (r15989 (d)) the verb lay UNREAD: «never sent» is said, the person presses again, and the wrapper wakes with both in its input — ONE yes');
const wakeRun = async (engine) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {}, sentSaid = () => w.notices.filter((n) => /it was sent on the count the dialog showed/.test(n)).length;
  try {
    D.read(); H.go(1000); await w.call('POST', PRESS); silence(H);
    out.first = w.eng._resetCreditTries.get(w.A).outcome; out.free = await look(w); out.second = said14(await w.call('POST', PRESS));
    const [k1, k2] = keysOf(w), t = w.eng._resetCreditTries.get(w.A); H.go(1000);
    D.ask(k1); let n = w.notices.length; D.answer(k1, nothingSent('closed')); out.one = [goesOf(w).join(), w.notices.length - n, t.idempotencyKey === k2 && t.outcome === null && !t.sentAt].join('|');
    const lines = (p) => { const l = console.log, got = []; console.log = (x) => got.push(String(x)); try { w.eng.recordCodexQuotaSignal(w.session, p); } finally { console.log = l; } return got.filter((x) => /failed \(stand-in: no answer\) — the consume goes out on the count the dialog showed/.test(x)).length; };   // the journal's own line for it
    out.journal = [lines({ type: 'rate_limits_updated', onDemand: true, error: 'stand-in: no answer', beforeReset: true, idempotencyKey: k2, asks: true })]; out.yes = goesOf(w).join(); out.early = sentSaid();
    out.journal.push(lines({ type: 'reset_credit_sent', idempotencyKey: k2, attempt: 1 })); out.left = sentSaid();
    n = w.notices.length; D.answer(k2, { outcome: 'nothingToReset', attempts: 1 }); out.end = [t.outcome, w.notices.length - n].join(); out.charges = charges(w);
    return out;
  } finally { H.off(); }
};
const w28 = await wakeRun(engMod);
console.log(`    facts: ${JSON.stringify(w28)}`);
ok(w28.first === 'not-sent' && w28.free === 'free' && w28.second[0] === 200 && w28.one === 'false|0|true' && w28.yes === 'false,true' && w28.charges === 1, 'the first key, closed long ago, is told NO and says nothing to anybody; the second press, open, is told yes — one request, charged once', w28);
ok(w28.early === 0 && w28.left === 1 && w28.journal.join() === '0,1', '«it was sent on the count the dialog showed» is said when the request LEFT, never at the yes — to the person and in the journal (round 563)', w28);
ok(w28.end === 'nothingToReset,1', '…and the answer to the second press is told to the person who made it', w28);
const x28s = await wakeRun(MUT.load(ENG, anchored(ESRC, ', say: !asks });', ', say: true });', 'said at the yes'), 'rct-28-early'));
ok(x28s.early === 1 && x28s.journal.join() === '1,0', 'RED CONTROL (said at the yes): «it was sent» while nothing has left — red', x28s);

console.log('㉙ (r15989 (b)) THE HUB IS AWAY when the wrapper asks: nothing is sent, and the person is told when both are back');
/** the press, then the hub is gone; the wrapper's read fails at 20 s. `within` = the next hub is there before its 25 s are over: its ask comes live. Else its file holds the ask and
 *  «no verdict», read back at the attach, before any page is open */
const awayRun = async (engine, { within = false, read = false } = {}) => {
  const w = world({ engine, session: true }), H = inHand(), D = door(w), out = {}, page = { open: false, wss: Object.assign(new EventEmitter(), { clients: new Set() }) };
  try {
    D.read(); H.go(1000); const pressed = Date.now(); await w.call('POST', PRESS); const key = keysOf(w)[0];
    H.go(within ? 20_000 : 60_000); const v = world({ engine, root: w.root, session: true, page }), t = v.eng._resetCreditTries.get(v.A);
    out.back = t.outcome;
    if (within) { const E = door(v, v.session, D.R); if (read) { E.read(); out.judged = t.settled && t.settled.how; H.go(1000); } E.ask(key); out.goes = goesOf(v).join(); out.open = t.outcome === null; return out; }   // `read` = a reading had settled the guess before the ask
    const rec = (ms, payload) => JSON.stringify({ timestamp: new Date(pressed + ms).toISOString(), type: 'event_msg', payload }) + '\n';
    fs.writeFileSync(path.join(v.root, 'data', 'session-buffers', 'cx1.buf'), rec(20_000, { type: 'rate_limits_updated', onDemand: true, error: 'stand-in: no answer', beforeReset: true, idempotencyKey: key, asks: true }) + rec(45_000, { type: 'reset_credit_result', idempotencyKey: key, ...nothingSent('no-verdict') }));
    quiet(() => v.eng.catchUpResetCreditFromBuffer(v.session, 'cx1')); out.goes = goesOf(v).join(); out.outcome = t.outcome; out.nobody = v.notices.length;
    const pv = (await v.call('GET', PRESS)).body || {}; out.dialog = pv.notSent ? Math.abs(pv.notSent.atSec - pressed / 1000) < 5 : null; out.free = await look(v);
    page.open = true; page.wss.emit('connection'); page.wss.emit('connection'); out.told = v.notices.filter((n) => /^Reset credit not used on Cx Held — VibeSpace did not answer the conversation in time, so nothing was sent and no credit was used\. Use it again from the Agents list\.$/.test(n)).length;
    const z = world({ engine, root: w.root, session: true }); out.kept = !!((await z.call('GET', PRESS)).body || {}).notSent;   // …and after one more start: on its record
    out.next = said14(await v.call('POST', PRESS)); out.gone = !((await v.call('GET', PRESS)).body || {}).notSent;
    return out;
  } finally { H.off(); }
};
const h29 = { away: await awayRun(engMod), within: await awayRun(engMod, { within: true }), judged: await awayRun(engMod, { within: true, read: true }) };
console.log(`    facts: ${JSON.stringify(h29)}`);
ok(h29.away.goes === '' && h29.away.outcome === 'skipped' && h29.away.free === 'free' && h29.away.nobody === 0 && h29.away.told === 1, 'the wrapper waited its 25 s alone: no yes is written to nobody, the account is free — and the notice, which met no open page at the start, is told to the first page that connects, once', h29.away);
ok(h29.away.dialog === true && h29.away.kept && h29.away.next[0] === 200 && h29.away.gone, '…the dialog says it too, with the hour of that press, also after one more start; the next press takes the line away', h29.away);
ok(h29.within.back === 'unknown' && h29.within.open && h29.within.goes === 'true', 'a hub that is back inside those 25 s hears the ask itself: the press the start had guessed «may have gone out» is open again and gets its yes', h29.within);
ok(h29.judged.judged === 'not-landed' && h29.judged.open && h29.judged.goes === 'true', '…also when a reading had settled that guess a second before: a reading alone, with no newer press, refuses nothing', h29.judged);
const KEPT = "  _pressWords.push({ key, text, i18n });\n";
const x29t = await awayRun(MUT.load(ENG, anchored(ESRC, KEPT, '', 'told once, to whoever is there'), 'rct-29-nobody'));
ok(x29t.told === 0, 'RED CONTROL (told once, to whoever is there): nobody was, and the person never hears — red', x29t);
const x29r = await awayRun(MUT.load(ENG, anchored(ESRC, '  try { if (asks) reopenRevivedReadFirst(session, payload.idempotencyKey, { readFailed: true }); answerReadBeforePress(', '  try { answerReadBeforePress(', 'the guess stands'), 'rct-29-guess'), { within: true });
ok(x29r.goes === '' && !x29r.open, 'RED CONTROL (the start\'s guess stands over the ask): the wrapper is not answered though the hub is there — red', x29r);
// round 563: «it may have been spent» waits for a page as well — three presses with nobody there, one listener, a bound
const wordsRun = async (engine) => {
  const page = { open: false, wss: Object.assign(new EventEmitter(), { clients: new Set() }) }, w = world({ engine, session: true, page }), H = inHand(), D = door(w), out = {}, hours = [];
  try {
    for (let i = 0; i < 3; i++) {
      D.read(); H.go(1000); await w.call('POST', PRESS); const t = w.eng._resetCreditTries.get(w.A); H.go(1000); D.push(t.idempotencyKey); silence(H);
      hours.push(OF.when(t.goAt + RC.RESET_CREDIT_FLOOR_MS)); H.go(RC.RESET_CREDIT_FLOOR_MS);
    }
    out.nobody = w.notices.length; out.hours = new Set(hours).size; out.listeners = page.wss.listenerCount('connection');
    page.open = true; page.wss.emit('connection'); page.wss.emit('connection');
    out.told = w.notices.filter((n) => MAYBE.test(n)).map((n) => hours.findIndex((h) => n.includes(`can go at ${h} at the earliest`))).join(); out.left = page.wss.listenerCount('connection');
    return out;
  } finally { H.off(); }
};
const p29 = await wordsRun(engMod);
console.log(`    facts: ${JSON.stringify(p29)}`);
ok(p29.nobody === 0 && p29.hours === 3 && p29.told === '0,1,2' && p29.left === 0, '«it may have been spent» of three presses that met no open page is told to the first page that connects: each once, in their order, with its own hour', p29);
ok(p29.listeners === 1, '…behind ONE listener, however many wait', p29);
const x29u = await wordsRun(MUT.load(ENG, anchored(ESRC, "  tellPress(`codex-reset-unknown-${t.sid || 'helper'}-${Date.now()}`, word.text, word.i18n);", "  serverNotice(`codex-reset-unknown-${t.sid || 'helper'}-${Date.now()}`, word.text, { i18n: word.i18n });", 'told to whoever is there'), 'rct-29-unknown'));
ok(x29u.told === '', 'RED CONTROL («it may have been spent» told to whoever is there): nobody was, and the person never hears why the account waits — red', x29u);
const x29l = await wordsRun(MUT.load(ENG, anchored(ESRC, '  if (_pressWordsWait) return;\n', '', 'a listener a notice'), 'rct-29-listeners'));
ok(x29l.listeners === 3, 'RED CONTROL (a listener a notice, as before): three wait where one is enough — red', x29l);
const x29b = await wordsRun(MUT.load(ENG, anchored(ESRC, 'PRESS_WORDS_KEPT = 20;', 'PRESS_WORDS_KEPT = 2;', 'a bound of two'), 'rct-29-bound'));
ok(x29b.told === '1,2', 'the bound holds: with room for two, the newest two are told', x29b);

console.log('㉚ (round 563, money) A RESTART BETWEEN TWO PRESSES: the first wrapper wakes after the second press went out — ONE yes');
/** The first press lies unread in cx1's wrapper; the hub restarts inside the wait («may have gone out», no go on file). Then the account is free for a second press, two ways: its limit
 *  passes with no reading and the next limit is met (the read before the second press settles the old guess, and it stays BEHIND the second on file), or — `twin` — a reading settles it and the
 *  second press is made under the OTHER account record of the same sign-in (it stays the newest of its own record). The second goes out through cx2; then cx1 wakes, its read fails, it asks */
const newerRun = async (engine, { twin = false } = {}) => {
  const R = Math.floor(Date.now() / 1000) + (twin ? 3 * 86400 : 660), R2 = twin ? R : R + 7 * 86400, opts = { engine, session: true, ...(twin ? { twin: R } : {}) }, w = world(opts), H = inHand(), out = {};
  try {
    door(w, w.session, R).read(); H.go(1000); await w.call('POST', PRESS); const [k1] = keysOf(w);
    H.go(20_000); const v = world({ ...opts, root: w.root }), t = v.eng._resetCreditTries.get(v.A), bd = path.join(v.root, 'data', 'session-buffers'); out.back = [t.outcome, t.goAt || 0].join();
    fs.copyFileSync(path.join(bd, 'cx1.json'), path.join(bd, 'cx2.json'));
    const s2 = { ...v.session, _webuiId: 'cx2', backendSessionId: 'thread-2', name: 'cx-conv-2', ...(twin ? { _accountId: v.T } : {}) }; v.sessions.set('cx2', s2);
    const D1 = door(v, v.session, R2), D2 = door(v, s2, R2);
    if (twin) { H.go(RC.RESET_CREDIT_FLOOR_MS); D1.read(); } else { H.go(13 * 60_000); D2.wall(R2); }
    out.settled = t.settled ? t.settled.how : null; out.free = await look(v); H.go(1000);
    out.second = said14(await v.call('POST', { sessionId: 'cx2' }, twin ? v.T : v.A)); const k2 = keysOf(v)[0], t2 = v.eng._resetCreditTries.get(twin ? v.T : v.A);
    H.go(1000); D2.push(k2); quiet(() => v.eng.recordCodexQuotaSignal(s2, { type: 'reset_credit_sent', idempotencyKey: k2, attempt: 1 }));
    out.judged = t.settled ? t.settled.how : null; out.kept = k1 !== k2 && t2 !== t && (twin ? !t2.prior && v.eng._resetCreditTries.get(v.A) === t : t2.prior === t);
    H.go(1000); D1.ask(k1); out.goes = goesOf(v).join(); D1.answer(k1, nothingSent('no-verdict')); out.end = [t.outcome, t2.outcome, t2.sentAt > 0].join();
    return out;
  } finally { H.off(); }
};
const n30 = { behind: await newerRun(engMod), twin: await newerRun(engMod, { twin: true }) };
console.log(`    facts: ${JSON.stringify(n30)}`);
ok(n30.behind.back === 'unknown,0' && n30.behind.settled === null && n30.behind.free === 'free' && n30.behind.second[0] === 200 && n30.behind.judged === 'expired' && n30.behind.kept, 'the scene stands: revived with no go on file, its limit past with no reading, the second press goes, and the first stays on file behind it', n30.behind);
ok(n30.behind.goes === 'true', 'the first wrapper wakes and asks: it gets NO yes — one yes in all, the second press\'s', n30.behind);
ok(n30.twin.back === 'unknown,0' && n30.twin.settled === 'not-landed' && n30.twin.free === 'free' && n30.twin.second[0] === 200 && n30.twin.kept && n30.twin.goes === 'true', '…and the same where the second press was made under the other account record of the sign-in, which carries nothing of the first', n30.twin);
ok(n30.behind.end === 'skipped,,true' && n30.twin.end === 'skipped,,true', '…its own «no verdict» ends the first press; the second stays sent, waiting for its answer', n30);
const NEWER = '  if (resetCreditTryFor(t.key) !== t) { console.log(`[reset-credit] ${sid}: a read before the consume for the press revived';
// (r16210's rule, asked in ㉛, holds the first way too: the older press's limit has gone by there. So its red copy asks for neither, and the copy without this rule alone shows that)
const LIMIT = '  if (readFailed && Number(t.resetsAtSec) > 0 && Date.now() >= Number(t.resetsAtSec) * 1000) {';
const noNewer = anchored(ESRC, NEWER, NEWER.replace('resetCreditTryFor(t.key) !== t', 'false'), 'a newer press not asked for');
const engNewer = MUT.load(ENG, noNewer, 'rct-30-newer'), engNeither = MUT.load(ENG, anchored(noNewer, LIMIT, '  if (false) {', 'nor its limit'), 'rct-30-neither');
const x30 = { behind: await newerRun(engNeither), twin: await newerRun(engNewer, { twin: true }), alone: (await newerRun(engNewer)).goes };
ok(x30.behind.kept && x30.behind.goes === 'true,true' && x30.twin.kept && x30.twin.goes === 'true,true', 'RED CONTROL (a newer press not asked for, as before; the first way, nor the limit of ㉛): TWO YES for one limit, both ways — red', x30);
ok(x30.alone === 'true', '…and on the first way the limit of ㉛ alone holds the second yes too', x30);
const engRecord = MUT.load(ENG, anchored(ESRC, NEWER, NEWER.replace('resetCreditTryFor(t.key)', '_resetCreditTries.get(t.key)'), 'asked of the account record alone'), 'rct-30-record');
const x30r = { behind: await newerRun(engRecord), twin: await newerRun(engRecord, { twin: true }) };
ok(x30r.behind.goes === 'true' && x30r.twin.goes === 'true,true', 'RED CONTROL (asked of the account record alone, not of the sign-in): two yes again under the second record — red', x30r);

console.log('㉛ (r16210, money) A RESTART, THEN THE LIMIT RESETS BY ITSELF: the wrapper wakes after that and its read fails — no yes for a limit nobody saw');
/** as ㉚, with NO second press: the first press lies unread, the hub restarts inside the wait, and nothing reads the account. `late` = the wrapper wakes past the limit its press was made
 *  for; `read` = its read succeeds then, and states the next limit */
const pastRun = async (engine, { late = true, read = false } = {}) => {
  const R = Math.floor(Date.now() / 1000) + 660, w = world({ engine, session: true }), H = inHand(), out = {};
  try {
    door(w, w.session, R).read(); H.go(1000); await w.call('POST', PRESS); const [key] = keysOf(w);
    H.go(20_000); const v = world({ engine, root: w.root, session: true }), t = v.eng._resetCreditTries.get(v.A), D = door(v, v.session, late ? R + 7 * 86400 : R);
    out.back = [t.outcome, t.goAt || 0, t.resetsAtSec === R].join(); H.go(late ? 13 * 60_000 : 5 * 60_000); out.past = Date.now() >= R * 1000;
    const n = v.notices.length; if (read) D.push(key); else D.ask(key);
    out.goes = goesOf(v).join(); if (!out.goes) D.answer(key, nothingSent('no-verdict'));
    out.end = t.outcome; out.why = t.skipWhy || null; out.told = v.notices.slice(n).filter((x) => /^Reset credit/.test(x)).map((x) => (/the limit this dialog showed has moved since it opened/.test(x) ? 'moved' : /did not answer the conversation in time, so nothing was sent and no credit was used/.test(x) ? 'not answered' : x)).join('|');
    return out;
  } finally { H.off(); }
};
const p31 = { late: await pastRun(engMod), read: await pastRun(engMod, { read: true }), inside: await pastRun(engMod, { late: false }) };
console.log(`    facts: ${JSON.stringify(p31)}`);
ok(p31.late.back === 'unknown,0,true' && p31.late.past && p31.late.goes === '' && p31.late.end === 'skipped' && p31.late.told === 'not answered', 'the limit that press was made for has reset by itself, the wrapper\'s read fails and it asks: NO yes — its own «no verdict» ends the press, and the person reads that nothing was sent', p31.late);
ok(p31.read.past && p31.read.goes === 'false' && p31.read.why === 'window-moved' && p31.read.told === 'moved', '…a read that succeeds there is judged by the table as before: no, and the person reads that the limit has moved', p31.read);
ok(!p31.inside.past && p31.inside.goes === 'true', '…and before that limit resets, a failed read still gets its yes', p31.inside);
const x31 = await pastRun(MUT.load(ENG, anchored(ESRC, LIMIT, '  if (false) {', 'the limit not asked for'), 'rct-31-limit'));
ok(x31.past && x31.goes === 'true', 'RED CONTROL (the limit not asked for, as before): a credit goes out on the next limit, which nobody was shown — red', x31);

ok(process.env.CODEX_HOME === SHARED && fs.existsSync(path.join(SHARED, 'config.toml')) && (strayBefore || !fs.existsSync(STRAY)), 'every codex account of this suite was seeded from the suite\'s own folder, and none beside the checkout\'s files', { shared: fs.existsSync(path.join(SHARED, 'config.toml')), stray: fs.existsSync(STRAY), strayBefore });
report();
