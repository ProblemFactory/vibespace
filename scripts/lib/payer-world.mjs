// scripts/lib/payer-world.mjs — THE ONE WORLD of test-payer-unknown, -lift and -ends (row B-b189, lane hub-loop-stalls: one suite
// read 12.9 s by itself and is three now): the first suite's own lines, moved word for word — its waits, the scratch root, the modules, the copies
// that answer as the release does, the disk whose links a scene places, the pool of two members, one scene, the guard with its timers in the
// leg's hand, the timed continue and the wake's rig. Changed since: this file stands one folder deeper
// (REPO, the two `-landed` helpers), and the wake's rig has `drain`, `from` (the hub started again over a rig's folder) and `bound`.
// Each suite has its own scratch root, its own check, and puts the disk back at its end (`diskBack`).
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratchDir, anchored } from '../scratch.mjs';
import { mutantCopies } from '../mutant-copy.mjs';
import './ledger-asked.mjs';   // B-574d (r16329): a start books no turn ahead — the guards of these suites were asked once already
import { diskAnswered } from './disk-answers.mjs';
import { parkSettled } from './park-landing.mjs';   // 主开发 r10825: the park's landing, the one text
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = (rel) => fs.readFileSync(path.join(REPO, rel), 'utf8');
const sleep = async (ms) => { await new Promise((r) => setTimeout(r, ms)); await diskAnswered(); };   // …and whatever was asked of the disk by then has its answer (主开发 r18391): a few milliseconds are no fact on a slow one
const tick = () => sleep(3);   // the next run of the loop: run-reads asks a path once a run
const until = async (f, n = 400) => { for (let i = 0; i < n; i++) { if (f()) return true; await sleep(5); } return !!f(); };   // waits for a FACT; the bound only ends a wait that fails
const ROOT = scratchDir('payer-unknown');
process.env.CODEX_HOME = path.join(ROOT, 'shared-codex');   // never a real ~/.codex

const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const { waitEverySave } = require('./accounts-landed.cjs');
waitEverySave(AccountManager);
require('./auto-resume-landed.cjs').landEveryAutoResumeSave();
const { ClaudeCodeAdapter } = require(path.join(REPO, 'src/adapters/claude-code.js'));
const GUARD = require(path.join(REPO, 'src/server/spend-guard.js'));
const SA = require(path.join(REPO, 'src/spend-authorizer.js'));
const AR = require(path.join(REPO, 'src/server/auto-resume.js'));
const DELIVER = require(path.join(REPO, 'src/server/conversation-deliver.js'));
const DWO = require(path.join(REPO, 'src/server/delivery-wake.js'));
const RL = require(path.join(REPO, 'src/server/resume-line.js'));
const SH = require(path.join(REPO, 'src/server/stash-handover.js'));
const ROUTES = require(path.join(REPO, 'src/agent-routes.js'));
const UA = require(path.join(REPO, 'src/server/usage-attribution.js'));
const JM = require(path.join(REPO, 'src/job-model.js'));
const HOLD = require(path.join(REPO, 'src/server/groups-hold.js'));
const { JobManager } = require(path.join(REPO, 'src/jobs.js'));
const PRESS = require(path.join(REPO, 'src/write-origin.js')).pressOf({ headers: { 'sec-fetch-site': 'same-origin' } });

// ── THE RELEASE's OWN LINES, as controls: a copy of the accounts and of the engine that answers as the release does ──
const M = mutantCopies('payer-unknown', REPO);
const ENG = 'src/server/usage-pool-engine.js';
const engText = read(ENG), accText = read('src/accounts.js');
const EXPORTS_AT = '    noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor';
const withExports = (src) => anchored(src, EXPORTS_AT, '    payerAnswers, noMemberOf: noMemberNow, sessionBillingMember, wallKeyFor', 'the engine\'s export list');
const engNow = M.load(ENG, withExports(engText), 'now');
const HOLDER = ['(holder && !b.held && !b.unplaced && holderUnsaid(session)) || b.unknown', 'b.unknown', 'what a running program holds unsaid is asked by nobody'];
const engRelease = M.load(ENG, withExports(anchored(anchored(engText, "  if (!linkedId && told.why !== 'bound') return { id: null,", '  if (false) return { id: null,', 'the release: the pool\'s own id answers'), ...HOLDER)), 'release');
const engUnasked = M.load(ENG, withExports(anchored(engText, ...HOLDER)), 'holder-unasked');
const AccountsRelease = waitEverySave(M.load('src/accounts.js', anchored(anchored(accText,
  "        if (!(e && e.code === 'ENOENT')) return answer(nobodyFor(told, 'unread', e, true));\n", '', 'the release: an error falls to the default'),
"        return answer(nobodyFor(told, this.unplacedOf(poolId, sessKey) ? 'unplaced' : 'nobody', null, true));", '', 'the release: a link that names no account falls to the default'), 'release').AccountManager);

// ── THE DISK: only the links a scene places fail or hang; every other read is the real one ──
const disk = { bad: new Map(), hung: new Map(), stuck: new Set(), out: 0, peak: 0, asked: [] };   // stuck: a link the disk will not take away
const realLink = fs.readlinkSync, realLinkP = fs.promises.readlink, realUnlink = fs.unlinkSync;
fs.unlinkSync = function (p, ...a) { if (disk.stuck.has(String(p))) throw Object.assign(new Error('a placed refusal'), { code: 'EACCES' }); return realUnlink.call(this, p, ...a); };
const refusal = (p) => Object.assign(new Error('a placed refusal'), { code: disk.bad.get(p) });
fs.readlinkSync = function (p, ...a) { const k = String(p); if (disk.bad.has(k)) throw refusal(k); return realLink.call(this, p, ...a); };
fs.promises.readlink = function (p, ...a) {
  const k = String(p); disk.asked.push(k);
  if (disk.hung.has(k)) { disk.out++; disk.peak = Math.max(disk.peak, disk.out); return new Promise((r) => { disk.hung.set(k, () => { disk.out--; r(realLink(p)); }); }); }
  if (disk.bad.has(k)) return Promise.reject(refusal(k));
  return realLinkP.call(this, p, ...a);
};

// ── THE WORLD: one pool of two members, A its default; the real accounts and engine over a temp data folder ──
const CREDS = (id) => JSON.stringify({ claudeAiOauth: { accessToken: ['tok', id].join('-'), refreshToken: ['r', id].join('-'), expiresAt: Date.now() + 36e5, refreshTokenExpiresAt: Date.now() + 30 * 86400e3, subscriptionType: 'max' } });
const quietly = (fn) => { const o = [console.log, console.warn, console.error]; console.log = console.warn = console.error = () => { }; try { return fn(); } finally { [console.log, console.warn, console.error] = o; } };
let worlds = 0;
function world({ release = false, backend = 'claude', E = null, Am = null, more = {} } = {}) {   // `more`: what the hub hands the engine besides
  const root = path.join(ROOT, 'w' + (++worlds)), dataDir = path.join(root, 'data'), cacheDir = path.join(dataDir, 'usage-cache'), sessions = new Map();
  fs.mkdirSync(cacheDir, { recursive: true });
  const am = new (Am || (release ? AccountsRelease : AccountManager))({ dataDir });
  const mk = (tag) => {
    if (backend === 'codex') { const { id } = am.createCodexSubscription({ name: 'cx-' + tag }); fs.writeFileSync(path.join(am.codexSubDir(id), 'auth.json'), JSON.stringify({ auth_mode: 'chatgpt', tokens: { access_token: ['tok', tag].join('-') } })); return id; }
    const id = am.createSubscription({ name: 'acct-' + tag }).id; fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), CREDS(id), { mode: 0o600 }); return id;
  };
  const id = { A: mk('a'), B: mk('b') };
  const P = am.createPool({ name: 'pool-made-up', backend, members: [id.A, id.B] }).id;
  am.setPoolTarget(P, id.A); am.updatePool(P, { auto: true });
  const notices = [], eng = quietly(() => (E || (release ? engRelease : engNow)).create({
    app: { get() { }, post() { }, put() { }, delete() { }, use() { }, locals: {} }, rootDir: root, USAGE_CACHE_DIR: cacheDir, activeSessions: sessions, wss: { clients: new Set() }, WS_OPEN: 1, broadcastToSession() { },
    serverNotice: (id, text) => { notices.push(text); }, serverSetting: () => undefined, getAccounts: () => am, getHosts: () => ({ device: async () => ({ poolOrders: async () => { }, ackPoolOrdersLog() { } }) }),
    getUsageHistory: () => ({ _cost: () => 0, ingestRemoteEvents() { } }), recordUsageAttribution() { }, adapterRegistry: { get: () => ClaudeCodeAdapter },
    getAutoResume: () => ({ armIfEnabled() { return true; }, noteFireOutcome() { }, noteRecovered() { }, noteNoPoolTarget() { }, statusFor: () => null }), getQuotaProbe: () => null, getSessionMetaStore: () => null, ...more,
    ...(E ? { memberAnswerFor: (s, o) => UA.create({ activeSessions: sessions, accounts: am, usageHistory: { recordAttribution() { } } }).memberAnswerFor(s, o) } : {}),   // as the hub wires it: the member the slot record names
  }));
  const name = (x) => (x === P ? 'the pool\'s own id' : x === id.A ? 'A' : x === id.B ? 'B' : x == null ? 'nobody' : String(x));
  return { root, dataDir, cacheDir, am, eng, P, id, sessions, backend, name, notices };
}
let convs = 0;
/** one scene: a conversation of the pool, its link (or the pool's) in the named state; `heal()` puts the link right */
async function scene(kind, { release = false, backend = 'claude', code = 'EIO', w = null, E = null, Am = null, more = {} } = {}) {
  const W = w || world({ release, backend, E, Am, more }), sid = `sess-payer-${++convs}`;
  const own = W.am.sessionPoolLinkPath(W.P, sid), dflt = W.am._poolLinkDir(W.am.get(W.P));
  if (kind.startsWith('own')) { W.am.ensureSessionPoolLink(W.P, sid, W.id.B, { why: 'spawn' }); await tick(); }
  if (kind === 'own-error') disk.bad.set(own, code);
  if (kind === 'own-nobody') { fs.unlinkSync(own); fs.symlinkSync(path.join(W.root, 'elsewhere', 'sub-nobody-0001'), own); }
  if (kind === 'default-error') disk.bad.set(dflt, code);
  if (kind === 'absent') fs.unlinkSync(dflt);
  await tick();
  const s = { backend, mode: 'chat', host: null, _webuiId: sid, _accountId: W.P, pty: {}, name: 'Made Up Talk ' + convs, createdAt: Date.now(), _isStreaming: false };
  W.sessions.set(sid, s);
  const heal = async () => {
    disk.bad.delete(own); disk.bad.delete(dflt); disk.hung.delete(own); disk.hung.delete(dflt);
    if (kind === 'own-nobody') W.am.ensureSessionPoolLink(W.P, sid, W.id.B, { why: 'pin' });
    if (kind === 'absent') W.am.setPoolTarget(W.P, W.id.A);
    await tick();
  };
  return { ...W, W, kind, s, sid, own, dflt, link: kind.startsWith('own') ? own : dflt, place: kind.startsWith('own') ? `${W.P}/${sid}` : W.P, heal };
}
const forYou = () => { const items = []; return { items, add: (key, it) => { const r = { ...it, key, id: 'fy-' + (items.length + 1), status: 'open' }; items.push(r); return r; }, idsWhere: (f) => items.filter(f).map((i) => i.id), setStatus: (id, st) => { const i = items.find((x) => x.id === id); if (i) i.status = st; }, open: () => items.filter((i) => i.status === 'open') }; };
/** THE GUARD, the real one, over the scene's engine — its timers in the leg's hand (the lift's look is 30 s) */
let guards = 0;
function guardOf(sc, { dir = null, G = GUARD, todos = forYou(), more = {} } = {}) {
  const timers = [], logs = [], asks = { out: 0 }, dataDir = dir || path.join(ROOT, 'g' + (++guards)); fs.mkdirSync(dataDir, { recursive: true });
  const g = G.create({
    dataDir, serverSetting: () => undefined, identityOf: (s) => sc.eng.fireIdentityFor(s), noMemberOf: (s) => sc.eng.noMemberOf(s), payerUnknownOf: (s, how) => sc.eng.payerUnknownOf(s, how),
    payerAnswers: async (p, sid, how) => { asks.out++; try { return await sc.eng.payerAnswers(p, sid, how); } finally { asks.out--; } },
    getUserTodos: () => todos, log: (...a) => logs.push(a.join(' ')),
    schedule: (fn, ms) => { const t = { fn, ms, off: false }; timers.push(t); return t; }, unschedule: (t) => { if (t) t.off = true; }, ...more,
  });
  const looks = () => timers.filter((t) => !t.off && t.ms === 30000);
  // one look, waited to its end: every read it asked has answered, or is one of the `hang` that hang on the disk with their 5 s still running
  const settled = (hang) => until(() => timers.filter((x) => !x.off && x.ms === 5000).length === hang && asks.out === disk.out, 1200);
  const look = async ({ hang = 0 } = {}) => { const t = looks()[0]; if (!t) return false; t.off = true; t.fn(); await sleep(1); return settled(hang); };
  const passes = async (ms) => { for (const t of timers.filter((x) => !x.off && x.ms === ms)) { t.off = true; t.fn(); } await sleep(1); return settled(0); };   // …their own instant passed: 5 s (given up), 300 s (counted as out no more)
  const charged = () => { const out = {}; for (const [k, v] of Object.entries((g.snapshot().budget || {}).identities || {})) if (Array.isArray(v) && v.length) out[sc.name(k)] = v.length; return out; };
  const open = () => todos.open().filter((i) => String(i.itemKey || '').startsWith(GUARD.PAYER_ITEM)).length;   // the items of THIS word
  return { g, timers, logs, todos, dataDir, looks, look, passes, asks, open, charged };
}

// ── THE RIGS ──
// (b) the timed continue: the real timer's tick over a real wait
function timedRig(sc, G, { ARm = AR, onSend = null, more = {}, from = null } = {}) {   // `more`: what the hub hands the continue besides (its gate) · `from`: the hub started again over an earlier rig's folder
  const sent = [], asked = [], dir = from ? from.dir : path.join(ROOT, 'ar' + (++guards)); if (!from) fs.mkdirSync(dir);
  const ar = ARm.create({
    dataDir: dir, activeSessions: sc.sessions, serverSetting: (k) => (k === 'claude.autoResumeOnLimit' ? true : undefined), log: () => { }, notify: () => { }, broadcast: () => { },
    noMemberOf: (s) => sc.eng.noMemberOf(s), payerUnknownOf: (s) => sc.eng.payerUnknownOf(s), payerOf: (s) => sc.eng.payerOf(s), fireIdentity: (id, s) => sc.eng.fireIdentityFor(s),
    authorizeSpend: (id, s, identity, o) => { const v = G.g.authorize({ reason: o && o.ofPress ? 'bulk-resume' : 'auto-resume', session: s, sessionId: id, sessionName: s && s.name, identity, hold: !!(o && o.hold), inLine: !!(o && o.ofPress) }); asked.push(!!(v && v.ok)); return v; },
    authorizeSpendBatch: (items, reason) => G.g.authorizeBatch({ reason, items: items.map((it) => ({ session: it.session, sessionId: it.id, sessionName: it.session && it.session.name, identity: it.identity })) }),
    previewSpendBatch: (items) => G.g.previewBatch({ reason: 'bulk-resume', items: items.map((it) => ({ session: it.session, sessionId: it.id, identity: it.identity })) }),
    noteSpend: (id, s, identity, hold) => G.g.note({ reason: 'auto-resume', session: s, identity, hold }), releaseSpend: (id, s, hold) => G.g.release({ hold }),
    noteBatchSpend: (id, s, identity, hold, reason, press) => G.g.note({ reason, session: s, identity, hold, press }), notePress: (batchId, n, reason) => G.g.notePress({ reason, press: batchId, n }), notePressEnd: (batchId, delivered, more) => G.g.notePressEnd({ press: batchId, delivered, more }), wallVerdict: () => null, clearStopped: (id, s) => { s._stoppedBy = null; }, bulkPaceMs: 5,
    sendToSession: (id, s, text) => { sent.push({ id, text }); if (onSend) onSend(id); return true; }, ...more,
  });
  let resets = 0;   // of the moment it is armed: a wait whose reset has passed is never armed
  return { ar, sent, dir, arm: () => { resets = Date.now() + 60e3; return ar.armIfEnabled(sc.sid, sc.s, resets, '5h limit'); }, fire: async (n = 1) => { const a0 = asked.length, s0 = sent.length, was = (ar.statusFor(sc.sid) || {}).armed === true; ar.tick(resets + AR.GRACE_MS + n); if (was) await until(() => sent.length > s0 || (asked.length > a0 && asked[asked.length - 1] === false)); else await tick(); return sent.length; } };
}
// (c) the wake of a stopped conversation: the real park, line, start and hand-over; (d) the hand-over of a live one's kept messages
let rigs = 0;
// `from`: the hub started again over an earlier rig's folder and conversation; `bound`: the line gives up on a start after so many ms
function wakeRig(sc, G, { live = false, jobs = false, Sh = SH, Dw = DWO, Dl = DELIVER, from = null, bound = 0, wake = {}, channels = () => null } = {}) {   // `wake`: what the hub hands the wake besides; `channels`: the channels engine that hears of a hand-over
  const dataDir = from ? from.dataDir : path.join(ROOT, 'wk' + (++rigs)); if (!from) fs.mkdirSync(dataDir);
  const cid = from ? from.cid : `bbbbbbbb-0000-4000-8000-${String(1000 + rigs).padStart(12, '0')}`, c = { now: Date.now(), timers: [] }, up = new Set(), posts = [], reopens = [], logs = [], asked = [], hook = { claim: null, drain: null, onItsWay: null, onReopen: null, gate: null, post: null };
  const clock = { now: () => c.now, setTimeout: (fn, ms) => { const t = { at: c.now + Math.max(0, ms), fn }; c.timers.push(t); return t; }, clearTimeout: (t) => { const i = c.timers.indexOf(t); if (i >= 0) c.timers.splice(i, 1); } };
  if (live) { Object.assign(sc.s, { claudeSessionId: cid, backendSessionId: cid, pty: undefined }); up.add(cid); }
  let view = null;
  const deliver = Dl.create({
    dataDir, activeSessions: sc.sessions, serverSetting: () => undefined, retryClock: clock, log: (...a) => logs.push(a.join(' ')), renderBatch: ROUTES.renderMsgStash, getHosts: () => null, getConvIndex: () => null, emitPeerCard: () => true, onStashChange: () => { if (view) view.changed(); },
    peerMsg: { findPeer: (x) => (up.has(x) ? { name: x, socketPath: '/dev/null' } : null), postToPeer: async (peer, text) => { posts.push({ cid: peer.name, text }); const p = hook.post; hook.post = null; return p || { ok: true, phase: 'written' }; }, postChannelEvent: async () => ({ ok: false }) },
    authorizeSpend: (q) => { const v = hook.gate || G.g.authorize(q); if (hook.once) hook.gate = hook.once = null; asked.push(v && v.ok ? 'allowed' : (v && v.why) || '?'); return v; }, noteSpend: (r) => G.g.note(r), releaseSpend: (r) => G.g.release(r), spendStands: (q) => G.g.yesStands(q),
  });
  // `hook.claim`: what a hand-over's claim meets, before its frame; `drain`: what it meets behind it, as it takes out what went; `onItsWay`: what happens while a delivery's answer is on its way back to the hand-over; `onReopen`: while the wake's reopen answers;
  // `gate`: a verdict that stands in for the guard's own (`once`: for one ask); `post`: what the next post answers
  const door = Object.create(deliver, { deliverToConversation: { value: async (...a) => { const r = await deliver.deliverToConversation(...a); const h = hook.onItsWay; hook.onItsWay = null; if (h) await h(r); return r; } }, claimStash: { value: (...a) => { const h = hook.claim; hook.claim = null; if (h) h(); return deliver.claimStash(...a); } }, drainStash: { value: (...a) => { const h = hook.drain; hook.drain = null; if (h) h(); return deliver.drainStash(...a); } } });
  // `jobs`: the real jobs engine — a notice of a job whose conversation is not running waits in its stash, and is owed once it runs again
  const jm = !jobs ? null : new JobManager({ dataDir, log: (...a) => logs.push(a.join(' ')), broadcast: () => { }, notifyUser: () => { }, onStash: () => { if (view) view.changed(); }, deliverToConversation: (x, text, o) => deliver.deliverToConversation(x, text, o), onRetry: (fn) => deliver.onRetry(fn), peerReachable: (x) => deliver.peerReachable(x), noticeWakeWaiting: () => 'ut-waits-1', resolveWakeWaiting: () => 1 });
  view = Sh.create({ activeSessions: sc.sessions, getDeliver: () => door, getJobs: () => jm, getGroups: () => null, getChannels: channels, broadcastSessions: () => { }, renderMsgStash: ROUTES.renderMsgStash, renderNotifStash: JM.renderNotifStash, debounceMs: 5, log: { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')) }, now: () => c.now, schedule: (fn, ms) => clock.setTimeout(fn, ms), wakeBootGraceMs: 0, dataDir });
  const orch = Dw.create({
    resumeLine: RL.createResumeLine({ start: (e) => e.payload.run(e), log: () => { }, ...(bound ? { startBoundMs: bound } : {}) }), getStashHandover: () => view, now: () => c.now, sleep: () => Promise.resolve(), log: (...a) => logs.push(a.join(' ')),
    spendGuard: G.g, identityOf: (s) => sc.eng.fireIdentityFor(s), noMemberOf: (s) => sc.eng.noMemberOf(s), payerUnknownOf: (s) => sc.eng.payerUnknownOf(s), quotaVerdictFor: () => null, usageCacheKeyFor: () => null, isPoolScope: (x) => x === sc.P, ...wake,
    seams: {
      keyOf: (x) => ({ sessionKey: 'claude:' + x }), isArchived: () => false, rowOf: () => ({ headless: true, resumeContinues: 'goal' }), configAccountOf: () => null, heldAccountOf: () => null, noteResumed: () => { },
      factsOf: async () => ({ goal: 'none', timerMark: null, queue: 0, mode: 'chat', cwd: '/w', hostId: null, kept: true, stopReason: 'dead-socket-at-boot', stoppedAt: c.now - 60e3, endedBy: null, accountId: sc.P }),
      reopen: async (item, o) => { reopens.push(o && o.accountId); if (hook.onReopen) { const h = hook.onReopen; hook.onReopen = null; await h(); } up.add(cid); sc.sessions.set('w-' + cid, { claudeSessionId: cid, backendSessionId: cid, _webuiId: 'w-' + cid, _accountId: sc.P, name: 'resumed', mode: 'chat', backend: 'claude', host: null, createdAt: Date.now() }); return { ok: true, sessionId: 'w-' + cid }; },
      markPosting: (x) => deliver.markEndedPosting(x), markResumed: (x, f) => deliver.markEndedResumed(x, f), noteLateWake: (x, e, a) => deliver.noteLateWake(x, e, a), inboxOf: Object.assign(() => ({ open: true, ok: true }), { sessionGone: () => false }),
    },
  });
  if (!jobs) deliver.registerEndedWake((x, e) => orch.onEndedWake(x, e));
  const parkFile = path.join(dataDir, 'msg-retry.json');
  const settle = async () => { for (let i = 0; i < 4; i++) { await parkSettled(deliver, parkFile); await sleep(2); } };
  const run = async (ms) => { const to = c.now + ms; for (;;) { c.timers.sort((x, y) => x.at - y.at); const t = c.timers[0]; if (!t || t.at > to) break; c.timers.shift(); c.now = Math.max(c.now, t.at); t.fn(); await settle(); } c.now = to; await settle(); };
  const keep = (text) => deliver.stashFor(cid, { source: 'agent', kind: 'notification', fromName: 'Background Work · nightly', text });
  const kept = () => { const e = view.entriesOf(cid); return e.msg.length + e.jobs.length + e.retry.length; };
  const stop = async () => { sc.sessions.delete(sc.sid); up.delete(cid); const job = { id: 'jb-0a1b2c3d', kind: 'task', name: 'nightly', state: 'done', owner: { conversation: { id: cid } }, access: { view: 'all', control: 'session' }, runs: [] }; jm.jobs.set(job.id, job); jm._notifyOwner(job, { what: 'a made-up notice' }); const owes = await until(() => jm.wakeOwed(cid).length === 1); asked.length = 0; return owes; };   // (its own first try, of a conversation that does not run, is not this leg's)
  const back = () => { Object.assign(sc.s, { claudeSessionId: cid, backendSessionId: cid, pty: undefined }); sc.sessions.set(sc.sid, sc.s); up.add(cid); view.summaryFor(sc.s); };   // it runs again: a payload is built for it, as for every live one
  const waits = () => deliver.stashEntries(cid).length + deliver.retryEntries(cid).length + (jm ? jm.peekNotifs(cid).length : 0);   // what a hand-over on its way holds, too: `kept` counts what is free
  const goes = async (n = 1) => { for (let i = 0; i < 400 && !(posts.length >= n && waits() === 0); i++) { await run(1); await sleep(5); } };   // the n-th post is out and what it carried is taken; the clock goes on meanwhile, a road's next step may be armed behind a write of the disk
  // row B-8893: the session `s` goes on as `to`: it says so, the list of changed ids has it from now on, and what waits goes along (that list is the hub's one: `HOLD.setNames(null)` when the leg is over)
  const goesOnAs = (to, s) => { const from = Math.max(Date.now(), c.now); s.claudeSessionId = s.backendSessionId = to; up.delete(cid); up.add(to); HOLD.setNames({ owners: (list) => list.map(({ id, at }) => (id === cid && !(Number(at) > from) ? { id: to, at: from } : { id, at })) }); deliver.followNames(); };
  return { cid, dataDir, up, jm, deliver, view, posts, reopens, logs, asked, hook, kept, stop, back, goes, goesOnAs, run, keep, waiting: () => view.waitingAll()[cid] || null, owed: () => deliver.endedEntries(cid).length,
    result: () => { keep('nightly report finished'); return deliver.parkEndedWake(cid, { producer: 'jobs', spendReason: 'job-notification', kind: 'notification', fromName: 'Background Work · nightly', reason: 'done', meta: { jobId: 'jb-1', jobName: 'nightly', wake: 'result' } }); } };
}
const words = (x) => JSON.stringify(x);
const diskBack = () => { fs.readlinkSync = realLink; fs.promises.readlink = realLinkP; fs.unlinkSync = realUnlink; };

export { REPO, read, sleep, tick, until, ROOT, waitEverySave, HOLD, GUARD, SA, AR, DELIVER, DWO, SH, ROUTES, PRESS, M, ENG, withExports, engNow, engUnasked, disk, quietly, world, scene, guardOf, timedRig, wakeRig, words, realLink, CREDS, diskBack };
