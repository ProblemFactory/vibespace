#!/usr/bin/env node
// A LINKED HOLDER IN THE KEEPER (row B-98ea unit 1, lane A, lane hub-loop-stalls; 主开发 r6995 (2): THE UNIT's FIRST LAW).
// A linked VibeSpace's conversation holds a profile here through a holder key («bk-<8 hex>») that NO conversation of this VibeSpace
// carries. The real keeper over the fake agent-browser:
//   ① «ALL AGENTS» ADMITS NO LINKED HOLDER: its attach is judged by its LINK's entries only (commit 1's rule through decideAttach),
//     never by the session-table road (the holder's key read as a conversation key). RED: the release's attach (the key's road).
//   ② its own link's «All conversations of ‹B›» admits it; the lease KEEPS its facts (link, the stated key, the stated name) and no
//     session; another link's entry admits nothing; malformed facts are refused by name.
//   ③ a key a linked VibeSpace holds is never attached as a conversation of this VibeSpace (no facts ⇒ refused by name).
//   ④ THE RE-JUDGE reads the stored facts and is NEVER undecided: a list narrowed by another writer to a Task Group detaches the linked
//     lease now. RED: the release's re-judge (no session carries the key ⇒ «undecided», kept).
//   ⑤ ITS OWN LIVENESS WITNESS: while its link stands it outlives the reconcile's grace; the witness gone, the lease is dropped after
//     the grace. RED: no witness (the release's live keys) drops it.
//   ⑥ (主开发 r6995 (1)) the keeper's one raw hand-out on the mediated road: currentTabOf reads a mediated lease's tabs under its own
//     mediated view (its grant's address). RED: the release's read (leaseCliOpts on every road: the raw endpoint).
//   ⑦ (row B-98ea unit 2b, 主开发 r8725 / r8729) THE OWNER WATCHES A LINKED HOLDER: the keeper's holderTargetFor / holderLive (RED:
//     without the link engine's word); the REAL bridge — ONE gate before the socket on the holder shape only (every bearer, no page
//     headers, another site: 403, sign-in on and off, the holder shape mixed with the session shape; RED: no gate), a relay of its own
//     kind, watch only (nine drive / answer / tab / ticket messages refused by name, no pane kept, nothing reaches the browser; RED: the
//     bridge without its watch-only block), its witness (RED: a session's close ends it); 主开发 r8932: the link engine's own live verdict
//     (RED: the record's existence only), the end BY the lease's event or an upstream that closed first, in the unit's words (two REDs);
//     the page's pins and words.
//   ⑦b (row B-98ea unit 2d C3, 主开发 r9191 (7)) THE PICTURE's ROAD in the real keeper: pictureForLease hands its taker the lease's GRANT
//     url and the tab the lease's own session marks current (its tab list read under that grant); a mediated and a paired profile are
//     refused by name before any taker. RED: a road that hands the browser's own endpoint.
// Run: node scripts/test-browser-peer-holder.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { scratch, deadPort, anchored } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { checker } from './lib/check.mjs';
import { standInTwins, neverReached } from './lib/stand-in-twin.mjs';   // 主开发 r7813 (2)
import { endId } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
const DEAD_CDP = await deadPort(); // the fake's cdp-url: a port the kernel just released, never a fixed one (§81)
const require = createRequire(import.meta.url);
const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const B = require('../src/browser-profiles.js');
const K = require('../src/server/browser-keeper.js');
const F = require('../src/browser-facts.js');
const GS = require('../src/server/grants-store.js');
const M = mutantCopies('browser-peer-holder', REPO);
const { ok, report } = checker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const quiet = { log() { }, warn() { }, error() { } };
let clock = Date.UTC(2026, 11, 1, 12, 0, 0);
const now = () => clock;
// ── scratch world ──
const ROOT = scratch('browser-peer-holder');
fs.rmSync(ROOT, { recursive: true, force: true });
const HOME = path.join(ROOT, 'home'); fs.mkdirSync(path.join(HOME, '.agent-browser'), { recursive: true });
const DATA = path.join(ROOT, 'data'); fs.mkdirSync(DATA, { recursive: true });
const BIN = path.join(ROOT, 'bin'); fs.mkdirSync(BIN, { recursive: true });
const AB_STATE = path.join(ROOT, 'ab-state'); fs.mkdirSync(AB_STATE, { recursive: true });
const NODE_DIR = path.dirname(process.execPath);
const PATH_ENV = `${BIN}:${NODE_DIR}:${process.env.PATH || '/usr/bin:/bin'}`;
process.env.PATH = PATH_ENV;
// The fake agent-browser (the takeover suite's: a daemon that is a real `sleep`).
fs.writeFileSync(path.join(BIN, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const PI = require(${JSON.stringify(path.join(REPO, 'src', 'proc-identity.js'))});   // 主开发 r5980: its daemon is signalled only by its identity, recorded at its birth
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const argv = process.argv.slice(2).filter((x) => x !== '--pin-tab');
const [a, b] = argv;
if (a === '--version') { console.log('agent-browser 0.38.0'); process.exit(0); }
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? '0.38.0' : null } }); process.exit(0); }
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, id: PI.identityOf(c.pid), profile: process.env.AGENT_BROWSER_PROFILE || null }; writeState(s); fs.appendFileSync(path.join(path.dirname(st), 'launches.log'), JSON.stringify({ ns, ...s }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'tab' && b === 'list' && process.env.FAKE_AB_TABS) { out({ success: true, data: { tabs: JSON.parse(process.env.FAKE_AB_TABS) } }); process.exit(0); }   // row B-98ea 2d C3: a world that plants its tabs
if (a === 'get' && b === 'box') { out({ success: true, data: { x: 10, y: 20, width: 100, height: 30 } }); process.exit(0); }
if (a === 'record') { fs.appendFileSync(path.join(st, 'records.log'), JSON.stringify({ argv, ns, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n'); out({ success: true, data: {} }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && s.id && PI.signalIdentity(s.id, 'SIGKILL').ok) closed = 1; try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
/** the stand-in's drivers of ONE data folder: two keepers of this suite are two VibeSpaces, and a driver the other one's folder started is refused by name (`driver_not_ours`, row B-5a6d) */
const driversOf = (tag) => { const d = path.join(AB_STATE, tag); fs.mkdirSync(d, { recursive: true }); return d; };
function reapAll() { for (const l of launches()) endId(l.id, 'SIGKILL'); }   // each daemon by the identity its birth recorded (a pid alone is never signalled)
const servers = [];
let realKeeper = null;
function cleanup() { try { realKeeper?.shutdown?.(); } catch { } reapAll(); for (const s of servers) { try { s.close(); } catch { } } fs.rmSync(ROOT, { recursive: true, force: true }); }
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });
const LINK = 'pl-1a2b3c4d', OTHER_LINK = 'pl-99990000', HOLDER = 'bk-5eed0001', LOCAL = 'bk-0000000a';
/** the wiring's answer, as server.js's (src/server/mounts-plugins-wiring.js taskIdsForKey, pinned both ways below): a key a running
 *  session of this VibeSpace carries is live (no groups); any other key «no running session carries it» */
const taskIdsStandIn = (bk) => (bk === LOCAL ? { ids: [], unreadable: false, live: true } : { ids: [], unreadable: false, live: false });
const FACTS = { link: LINK, key: 'conv-b-0001', name: 'Planner (its own name)' };
const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
/** the row a profile's list holds AS THE STORE READS IT (the store's read road over its own file: the write stays dark in commit 1) */
function rowAsRead(tag, id, to) {
  const d = path.join(ROOT, 'rows-' + tag); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'grants.json'), JSON.stringify({ v: 1, rows: [{ door: 'browser-profile', resource: id, to, except: [] }] }));
  return B.useOfRows(GS.create({ dataDir: d }).rowsFor('browser-profile', id));
}
/** ONE keeper (the tree's, or a copy) over its own data folder: three profiles, their lists planted as the store reads them */
function keeperOf(Kmod, tag, { witness = null, settings = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const rtEnv = { FAKE_AB_STATE: driversOf(tag), PATH: PATH_ENV, HOME };
  const peerHolders = { held: (bk) => bk === HOLDER, live: (bk, f) => !!(witness && witness.on && bk === HOLDER && f && f.link === LINK) };
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: (key) => (settings && Object.prototype.hasOwnProperty.call(settings, key) ? settings[key] : undefined), serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([LOCAL]), runtime: F.createBrowserRuntime({ env: rtEnv }), facts: F.createBrowserFacts({ env: rtEnv }), log: quiet, now, install: false, peerHolders,
    // the wiring's answer, as server.js's: a key a running session of this VibeSpace carries is live (no groups); any other key «no running session carries it»
    taskIdsForKey: taskIdsStandIn });
  const mk = (label, id, to) => { k.createProfile({ label }, { id, legacy: true }); const p = k.profile(id); p.grantUse = rowAsRead(`${tag}-${id}`, id, to); return p; };
  const all = mk('Everyone here', 'bp-0000a001', [{ kind: 'everyone' }]);
  const own = mk('Linked use', 'bp-0000a002', [{ kind: 'peer', peer: LINK, of: 'everyone' }]);
  const other = mk('Another link', 'bp-0000a003', [{ kind: 'peer', peer: OTHER_LINK, of: 'everyone' }]);
  return { k, all, own, other, D };
}
const tryAttach = async (k, o) => { try { const r = await k.attach(o); return { ok: true, r }; } catch (e) { return { ok: false, code: e && e.code, error: String(e && e.message) }; } };

// 主开发 r12579 F9: THE SUITE HOLDS ITS LOOP for its legs' length — the keeper's attach road waits on races against unref'd timers
// (src/server/browser-keeper.js, src/browser-facts.js: a hub's own waits never hold its loop) and the fake's daemon is a detached,
// unref'd `sleep`; once the fake CLI's child has exited nothing holds the loop, and node ends a pending top-level await with code 13
// (the follow's gate, at load, at ②'s attach). Cleared before the report
const KEEP = setInterval(() => { }, 1 << 30);
console.log('① «All agents» admits no linked holder; ② its own link admits it; ③ a holder key is never a conversation here');
{
  const { k, all, own, other } = keeperOf(K, 'cure');
  const a1 = await tryAttach(k, { profileId: all.id, browserKey: HOLDER, peer: FACTS });
  ok(!a1.ok && a1.code === 'not_owner', `«ALL AGENTS» ADMITS NO LINKED HOLDER: the attach of a linked holder on «${all.label}» is refused (${a1.code})`, a1);
  const a2 = await tryAttach(k, { profileId: own.id, browserKey: HOLDER, peer: FACTS });
  const l2 = a2.ok ? (k.leasesFor(HOLDER) || []).find((l) => l.profileId === own.id) : null;
  ok(a2.ok && !!l2 && l2.sessionId === null && !!l2.peer && l2.peer.link === LINK && l2.peer.key === FACTS.key && l2.peer.name === FACTS.name, 'ITS OWN LINK\'s «All conversations» admits it: the lease keeps the link, the stated key and the stated name, and no session', l2);
  const a3 = await tryAttach(k, { profileId: other.id, browserKey: HOLDER, peer: FACTS });
  ok(!a3.ok && a3.code === 'not_owner', `another link's entry admits nothing (${a3.code})`, a3);
  const a4 = await tryAttach(k, { profileId: own.id, browserKey: HOLDER, peer: { link: 'pl-nothex!', key: 'conv-b-0001' } });
  ok(!a4.ok && a4.code === 'bad_peer', `malformed facts are refused by name (${a4.code})`, a4);
  const a5 = await tryAttach(k, { profileId: all.id, browserKey: HOLDER });
  ok(!a5.ok && a5.code === 'peer_holder', `A KEY A LINKED VIBESPACE HOLDS is never attached as a conversation here (${a5.code})`, a5);
  const a6 = await tryAttach(k, { profileId: all.id, browserKey: LOCAL, sessionId: 'sess-a' });
  ok(a6.ok, 'a conversation of this VibeSpace still attaches on «All agents», as before', a6);
  k.shutdown();
}
{
  const REL = anchored(KSRC, 'conversationKeys: linked ? null : keysOfKey(browserKey), peer: linked ? peer : null, forkOf: linked ? null : forkOfKey(browserKey) });', 'conversationKeys: keysOfKey(browserKey) });', 'the release attach: the key read as a conversation');   // stale-pins: kept — the release's attach, planted back as the RED
  const Kr = M.load('src/server/browser-keeper.js', REL, 'release-attach');
  const { k, all } = keeperOf(Kr, 'red-attach');
  const r = await tryAttach(k, { profileId: all.id, browserKey: HOLDER, peer: FACTS });
  ok(r.ok, 'RED (the release\'s attach: the holder\'s key read as a conversation key): «All agents» ADMITS the linked holder', r);
  k.shutdown();
}

console.log('④ the re-judge reads the stored facts and is never undecided');
async function narrowed(Kmod, tag) {
  const w = keeperOf(Kmod, tag);
  const a = await tryAttach(w.k, { profileId: w.own.id, browserKey: HOLDER, peer: FACTS });
  // another writer narrows the list to a Task Group (the store's own write: a local entry), the keeper's hook re-judges
  const g = GS.forDir(w.D);
  const s = g.set('browser-profile', w.own.id, { to: [{ kind: 'group', id: 'g-0000aaaa' }], except: [] }, 'user');
  await sleep(20);
  const kept = (w.k.leasesFor(HOLDER) || []).some((l) => l.profileId === w.own.id);
  w.k.shutdown();
  return { attached: a.ok, written: !!(s && s.ok), kept };
}
{
  const c = await narrowed(K, 're-cure');
  ok(c.attached && c.written && !c.kept, 'A LIST NARROWED BY ANOTHER WRITER to a Task Group: the linked lease is judged by its stored facts and DETACHED now (never «undecided»)', c);
  const REL = anchored(KSRC, "      const peerRoad = !!l.peer;\n", "      const peerRoad = false;\n", 'the release re-judge: the live facts road');   // the release's re-judge (the session-table road), planted as the RED
  const r = await narrowed(M.load('src/server/browser-keeper.js', REL, 'release-rejudge'), 're-red');
  ok(r.attached && r.written && r.kept, 'RED (the release\'s re-judge: no session carries the key, its groups unread): the linked lease is KEPT «undecided»', r);
}

console.log('⑤ its own liveness witness');
async function graced(Kmod, tag, witnessOn) {
  const witness = { on: witnessOn };
  const w = keeperOf(Kmod, tag, { witness });
  await tryAttach(w.k, { profileId: w.own.id, browserKey: HOLDER, peer: FACTS });
  w.k.reconcile({ graceMs: 120000 });
  clock += 121000;
  w.k.reconcile({ graceMs: 120000 });
  const kept = (w.k.leasesFor(HOLDER) || []).some((l) => l.profileId === w.own.id);
  w.k.shutdown();
  return kept;
}
{
  ok(await graced(K, 'live-on', true), 'WHILE ITS LINK STANDS the linked lease outlives the reconcile\'s grace (its witness, not a session)');
  ok(!(await graced(K, 'live-off', false)), 'the witness gone (an ended link, an idle holder): the lease is dropped after the grace');
  const REL = anchored(KSRC, "    try { if (peerHolders && typeof peerHolders.live === 'function') { const unread", "    try { if (false) { const unread", 'no witness: the release live keys');
  ok(!(await graced(M.load('src/server/browser-keeper.js', REL, 'no-witness'), 'live-red', true)), 'RED (the release\'s live keys, no witness): the linked lease is dropped though its link stands');
}
console.log('⑥ the keeper\'s one raw hand-out on the mediated road (currentTabOf), cured (主开发 r6995 (1))');
const GRANT = `ws://127.0.0.1:${DEAD_CDP}/m/${'G'.repeat(32)}/devtools/browser`;
/** a stand-in mediating proxy: its grant's address, every other ask a no-op (no connection is ever made: the read is what the leg sees) */
const mediatorStandIn = () => new Proxy({ available: () => true, port: 0, list: () => [], interruptionOf: () => null, adopt: async () => { },
  grantFor: async () => ({ token: 'G'.repeat(32), url: GRANT, httpBase: '', view: {} }), urlFor: () => GRANT }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? () => undefined : undefined) });
async function mediatedTab(Kmod, tag) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const rtEnv = { FAKE_AB_STATE: driversOf(tag), PATH: PATH_ENV, HOME };
  const rt0 = F.createBrowserRuntime({ env: rtEnv }), calls = [];
  const rt = { ...rt0, exec: async (ns, argv, opts) => { calls.push({ ns, argv: [...argv], env: (opts && opts.extraEnv) || {} }); return rt0.exec(ns, argv, opts); } };
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: () => undefined, serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([LOCAL]), runtime: rt, facts: F.createBrowserFacts({ env: rtEnv }), log: quiet, now, install: false, mediator: mediatorStandIn() });
  k.createProfile({ label: 'Shared with every conversation' }, { id: 'bp-0000a009', legacy: true });
  const p = k.profile('bp-0000a009'); p.legacy = false; p.sharing = 'instance'; p.grantUse = rowAsRead(`${tag}-m`, p.id, [{ kind: 'everyone' }]);   // an instance-shared profile (the mediated road)
  const a = await tryAttach(k, { profileId: p.id, browserKey: LOCAL, sessionId: 'sess-m' });
  calls.length = 0;
  const c = await k.currentTabOf({ profileId: p.id, browserKey: LOCAL });
  const tl = calls.find((x) => x.argv[0] === 'tab' && x.argv[1] === 'list');
  k.shutdown();
  return { attached: a.ok, err: a.ok ? null : a.code, answer: c && (c.ok ? 'ok' : c.code), tabList: tl ? { ns: tl.ns, cdp: tl.env.AGENT_BROWSER_CDP || null, namespace: tl.env.AGENT_BROWSER_NAMESPACE || null } : null };
}
{
  const c = await mediatedTab(K, 'med-cure');
  ok(c.attached && !!c.tabList && c.tabList.cdp === GRANT && !!c.tabList.namespace && c.tabList.ns === c.tabList.namespace && c.tabList.namespace !== 'vs-bp-0000a009', 'A MEDIATED lease\'s current tab is read under its OWN mediated view (its grant\'s address, its own namespace — the call names it too, 主开发 r11816 S3: the plain file its session\'s other calls name) — never the raw endpoint', c);
  const REL = anchored(KSRC, "    } else o = await leaseCliOpts(p.id, bk);\n", "    } else o = await leaseCliOpts(p.id, bk);\n    if (isMediated(p)) { o = await leaseCliOpts(p.id, bk); ns = nsOf(p.id); }\n", 'the release read: the raw endpoint under the lease session');   // the release's read (leaseCliOpts on every road), planted as the RED
  const r = await mediatedTab(M.load('src/server/browser-keeper.js', REL, 'raw-tab'), 'med-red');
  ok(r.attached && !!r.tabList && r.tabList.cdp !== GRANT && /^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//.test(String(r.tabList.cdp)), 'RED (the release\'s read: leaseCliOpts on the mediated road): the tab list is asked over the RAW endpoint under the lease\'s session', r);
}

console.log('⑦ the scope road in the REAL keeper (主开发 r7319 M6): a linked holder is handed the scoped address only');
/** ONE keeper with a mediating proxy stand-in and three profiles a link's row admits: on this computer, instance-shared, paired */
async function scopeWorld(Kmod, tag, { grantsSeen = null, tabs = null, pictureTaker = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const rtEnv = { FAKE_AB_STATE: driversOf(tag), PATH: PATH_ENV, HOME, ...(tabs ? { FAKE_AB_TABS: JSON.stringify(tabs) } : {}) };
  const rt0 = F.createBrowserRuntime({ env: rtEnv }), calls = [];
  const rt = { ...rt0, exec: async (ns, argv, opts) => { calls.push({ ns, argv: [...argv], env: (opts && opts.extraEnv) || {}, timeout: opts && opts.timeout }); return rt0.exec(ns, argv, opts); } };
  const peerHolders = { held: (bk) => bk === HOLDER, live: (bk, f) => bk === HOLDER && !!f && f.link === LINK };
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: () => undefined, serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([LOCAL]), runtime: rt, facts: F.createBrowserFacts({ env: rtEnv }), log: quiet, now, install: false, peerHolders,
    mediator: grantsSeen ? new Proxy(mediatorStandIn(), { get: (t, k) => (k === 'grantFor' ? async (o) => { grantsSeen.push({ browserKey: o.browserKey, targetIds: [...(o.targetIds || [])] }); return t.grantFor(o); } : t[k]) }) : mediatorStandIn(),
    taskIdsForKey: taskIdsStandIn, ...(pictureTaker ? { pictureTaker } : {}) });
  const mk = (label, id, extra, to = [{ kind: 'peer', peer: LINK, of: 'everyone' }]) => { k.createProfile({ label }, { id, legacy: true }); const p = k.profile(id); Object.assign(p, extra || {}); p.grantUse = rowAsRead(`${tag}-${id}`, id, to); return p; };
  const local = mk('On this computer', 'bp-0000a011');
  const both = mk('Here and linked', 'bp-0000a014', {}, [{ kind: 'everyone' }, { kind: 'peer', peer: LINK, of: 'everyone' }]);
  const shared = mk('Shared with every conversation', 'bp-0000a012', { legacy: false, sharing: 'instance' });
  const paired = mk('On a paired machine', 'bp-0000a013', { host: 'h-paired01' });
  return { k, local, shared, paired, both, calls };
}
{
  const w = await scopeWorld(K, 'scope');
  const lr = w.k.peerRoadOf(w.local.id, 'bk-00000000'), mr = w.k.peerRoadOf(w.shared.id, 'bk-00000000'), pr = w.k.peerRoadOf(w.paired.id, 'bk-00000000');
  ok(lr.ok === true && !mr.ok && mr.code === 'peer_profile_kind' && mr.why === 'mediated' && !pr.ok && pr.code === 'peer_profile_kind' && pr.why === 'paired', 'THE SCOPE ROAD ONLY, in the real keeper: a profile on this computer is admitted; an instance-shared one (mediated) and a paired machine\'s are refused by name', { lr, mr, pr });
  const a = await tryAttach(w.k, { profileId: w.local.id, browserKey: HOLDER, peer: FACTS });
  w.calls.length = 0;
  await w.k.execForLease(w.local.id, HOLDER, ['get', 'title'], { timeout: 4321 });
  const c = w.calls[0] || null;
  ok(a.ok && !!c && c.env.AGENT_BROWSER_CDP === GRANT && c.timeout === 4321 && JSON.stringify(c.argv) === '["get","title"]', 'ONE driver call under the linked lease\'s SCOPED address (its grant\'s, never the raw endpoint), its deadline handed on', { a, c });
  w.k.shutdown();
  const OPEN = anchored(KSRC, "    if (r && r.mode === M.SCOPE_MODE && !r.paired && !p.host) return { ok: true };\n", "    return { ok: true };\n", 'the scope road\'s verdict');
  const wr = await scopeWorld(M.load('src/server/browser-keeper.js', OPEN, 'open-road'), 'scope-red');
  const rm = wr.k.peerRoadOf(wr.shared.id, 'bk-00000000'), rp = wr.k.peerRoadOf(wr.paired.id, 'bk-00000000');
  ok(rm.ok === true && rp.ok === true, 'RED (a road verdict that admits every road): the mediated and the paired profiles are handed to a linked holder', { rm, rp });
  wr.k.shutdown();
  // 主开发 r7386 (4): the lease's executor never hands the RAW endpoint — RED a keeper whose execForLease does
  const RAW = anchored(KSRC, "    const o = await leaseCliOpts(String(profileId || ''), String(browserKey || ''));\n", "    const o = { extraEnv: { AGENT_BROWSER_CDP: (reg.browsers[String(profileId)] || {}).cdpUrl } };\n", 'the raw hand-out');
  const wx = await scopeWorld(M.load('src/server/browser-keeper.js', RAW, 'raw-exec'), 'scope-raw');
  const ax = await tryAttach(wx.k, { profileId: wx.local.id, browserKey: HOLDER, peer: FACTS });
  wx.calls.length = 0;
  await wx.k.execForLease(wx.local.id, HOLDER, ['get', 'title'], { timeout: 4321 });
  const cx = wx.calls[0] || null;
  ok(ax.ok && !!cx && cx.env.AGENT_BROWSER_CDP !== GRANT && /^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//.test(String(cx.env.AGENT_BROWSER_CDP)), 'RED (an executor that hands the raw endpoint): the driver call runs over the browser\'s OWN endpoint, outside any view', cx);
  wx.k.shutdown();
  // 主开发 r7386 (4): A TAB OUTSIDE THE HOLDER's VIEW — the linked holder's grant is handed ITS OWN tabs only, never another lease's
  const seen = [];
  const wv = await scopeWorld(K, 'scope-view', { grantsSeen: seen });
  const al = await tryAttach(wv.k, { profileId: wv.both.id, browserKey: LOCAL, sessionId: 'sess-view' });
  const lease = wv.k._reg().leases.find((l) => l && l.profileId === wv.both.id && l.browserKey === LOCAL);
  if (lease) { lease.targetId = 'T-conversation-here'; lease.tabs = ['T-conversation-here']; }
  seen.length = 0;
  const ah = await tryAttach(wv.k, { profileId: wv.both.id, browserKey: HOLDER, peer: FACTS });
  await wv.k.execForLease(wv.both.id, HOLDER, ['get', 'title'], { timeout: 4321 });   // the scope road's grant is minted at the call (leaseUrlFor)
  const hv = seen.filter((g) => g.browserKey === HOLDER);
  ok(al.ok && !!lease && ah.ok && hv.length >= 1 && hv.every((g) => !g.targetIds.includes('T-conversation-here')), 'A TAB OUTSIDE THE HOLDER\'s VIEW: the linked holder\'s grant is handed its OWN tabs only — a conversation\'s tab on the same browser is never in its view (the proxy refuses every tab outside it)', { hv });
  wv.k.shutdown();
  const ALL = anchored(KSRC, "    for (const l of reg.leases) if (l && l.profileId === pid && String(l.browserKey) === bk) {", "    for (const l of reg.leases) if (l && l.profileId === pid) {", 'every lease\'s tabs');
  const seenR = [];
  const wr2 = await scopeWorld(M.load('src/server/browser-keeper.js', ALL, 'all-tabs'), 'scope-view-red', { grantsSeen: seenR });
  await tryAttach(wr2.k, { profileId: wr2.both.id, browserKey: LOCAL, sessionId: 'sess-view' });
  const lr2 = wr2.k._reg().leases.find((l) => l && l.profileId === wr2.both.id && l.browserKey === LOCAL);
  if (lr2) { lr2.targetId = 'T-conversation-here'; lr2.tabs = ['T-conversation-here']; }
  seenR.length = 0;
  await tryAttach(wr2.k, { profileId: wr2.both.id, browserKey: HOLDER, peer: FACTS });
  await wr2.k.execForLease(wr2.both.id, HOLDER, ['get', 'title'], { timeout: 4321 });
  ok(seenR.filter((g) => g.browserKey === HOLDER).some((g) => g.targetIds.includes('T-conversation-here')), 'RED (a view built from every lease\'s tabs): the conversation\'s tab is handed into the linked holder\'s view', seenR);
  wr2.k.shutdown();
}

console.log('⑦b unit 2d C3: the picture\'s road in the REAL keeper — the grant\'s url and the current tab by the lease\'s own session');
{
  const TABH = 'A1B2C3D4'.repeat(4);
  /** a stand-in taker: runs the keeper's road and its after-the-capture read, records them, takes nothing */
  const takerOf = (asked) => ({ busy: () => false, take: async ({ road, interrupted }) => { const r = await road(); asked.push({ r, gone: r && r.ok ? await interrupted() : null }); return { ok: false, code: 'picture_unreadable', why: 'read_failed' }; } });
  const pictureIn = async (Kmod, tag) => {
    const asked = [];
    const w = await scopeWorld(Kmod, tag, { tabs: [{ targetId: TABH, active: true, url: 'about:blank', title: '' }], pictureTaker: takerOf(asked) });
    const a = await tryAttach(w.k, { profileId: w.local.id, browserKey: HOLDER, peer: FACTS });
    const lease = w.k._reg().leases.find((l) => l && l.profileId === w.local.id && l.browserKey === HOLDER);
    if (lease) lease.targetId = TABH;   // the lease has a tab of its own (a never-used session is never asked its list)
    w.calls.length = 0;
    await w.k.pictureForLease(w.local.id, HOLDER);
    return { w, a, asked, tl: w.calls.find((c) => c.argv[0] === 'tab' && c.argv[1] === 'list') || null };
  };
  const g = await pictureIn(K, 'picture');
  const q = g.asked[0] || null;
  ok(g.a.ok && g.asked.length === 1 && q.r.ok && q.r.url === GRANT && q.r.targetId === TABH && q.gone === false, 'the taker is handed the lease\'s GRANT url (never the browser\'s own) and the tab its session marks current; nothing interrupted', { a: g.a, asked: g.asked });
  ok(!!g.tl && g.tl.env.AGENT_BROWSER_CDP === GRANT, 'the current tab is read by the lease\'s OWN session under that same grant', g.tl);
  const sh = await g.w.k.pictureForLease(g.w.shared.id, HOLDER), pa = await g.w.k.pictureForLease(g.w.paired.id, HOLDER);
  ok(sh.code === 'peer_profile_kind' && sh.why === 'mediated' && pa.code === 'peer_profile_kind' && pa.why === 'paired' && g.asked.length === 1, 'a mediated and a paired profile: refused by name, no taker asked', { sh, pa });
  g.w.k.shutdown();
  const RAWP = anchored(KSRC, "        const url = raw ? await leaseUrlFor(p, bk, raw) : null;\n        if (!url || url === raw) return { ok: false, code: raw ? 'scope_unavailable' : 'browser_no_cdp' };   // the scoped url, or no picture: never the browser's own — the keeper's own refusal by its name (r9750 (f))\n", "        const url = raw;\n", 'the raw picture road');
  const rg = await pictureIn(M.load('src/server/browser-keeper.js', RAWP, 'raw-picture'), 'picture-raw');
  const rq = rg.asked[0] || null;
  ok(!!rq && rq.r.ok && rq.r.url !== GRANT && /^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//.test(String(rq.r.url)), 'RED (a road that hands the browser\'s own endpoint): the picture would be taken over the whole tab set, outside any view', rq);
  rg.w.k.shutdown();
  // unit 2e's follow (主开发 r10646 R1): THE REAL KEEPER's road for ONE PART — the note's reader is asked for THE TAB this road takes (its
  // own current tab), its spec handed to the taker; a reader that answers stale is refused BY NAME on the road, nothing captured
  {
    const asked2 = [], seenTabs = [];
    const w2 = await scopeWorld(K, 'picture-part', { tabs: [{ targetId: TABH, active: true, url: 'about:blank', title: '' }], pictureTaker: takerOf(asked2) });
    const a2 = await tryAttach(w2.k, { profileId: w2.local.id, browserKey: HOLDER, peer: FACTS });
    const lease2 = w2.k._reg().leases.find((l) => l && l.profileId === w2.local.id && l.browserKey === HOLDER);
    if (lease2) lease2.targetId = TABH;
    const SPEC = { ref: '@e3', role: 'button', name: 'Go', nth: 0 };
    await w2.k.pictureForLease(w2.local.id, HOLDER, { part: { ref: '@e3', specOf: (tid) => { seenTabs.push(tid); return { ok: true, spec: SPEC }; } } });
    await w2.k.pictureForLease(w2.local.id, HOLDER, { part: { ref: '@e9', specOf: (tid) => { seenTabs.push(tid); return { ok: false, why: 'stale' }; } } });
    const okd = asked2[0] && asked2[0].r, st = asked2[1] && asked2[1].r;
    ok(a2.ok && !!okd && okd.ok === true && okd.targetId === TABH && JSON.stringify(okd.part) === JSON.stringify({ spec: SPEC }) && !!st && st.ok === false && st.code === 'picture_part_stale' && st.why === 'stale' && asked2[1].gone === null && JSON.stringify(seenTabs) === JSON.stringify([TABH, TABH]),
      'unit 2e (r10646 R1): the real keeper\'s road asks the note\'s reader for the tab it takes (its current tab) and hands the part\'s spec to the taker; a stale answer is refused by name on the road (picture_part_stale) — nothing to capture', { asked: asked2.map((x) => x.r), seenTabs });
    w2.k.shutdown();
  }
}

console.log('⑧ the linked door over the REAL keeper (主开发 r7319 M1): browser.profiles, and every keeper member the door calls is an export');
{
  const PDm = require(path.join(REPO, 'src/server/browser-peer-door.js'));
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  const callsOf = (t) => [...new Set([...t.matchAll(/\bk\.([A-Za-z_]\w*)\b/g)].map((m) => m[1]))];
  // 主开发 r7813 (2): browser.profiles asks none of these — they answer NOTHING typed (a call throws by name)
  const bracket = { dialogAnswerFor: neverReached('bracket.dialogAnswerFor'), dialogTargetFor: neverReached('bracket.dialogTargetFor'), endVerb: () => { }, foreignOf: neverReached('bracket.foreignOf') };
  const engine = { holderOf: () => null, holderFor: neverReached('engine.holderFor') };
  const w = keeperOf(K, 'door-real');
  const pr = PDm.create({ keeper: w.k, engine, bracket, log: quiet }).profiles({ link: { id: LINK }, conversation: { key: FACTS.key } });
  ok(pr.ok && pr.profiles.length === 1 && pr.profiles[0].id === w.own.id && pr.profiles[0].label === 'Linked use', `browser.profiles over the REAL keeper: the one profile its link\'s row admits (${pr.profiles.map((x) => x.id).join(', ')})`, pr);
  const have = new Set(Object.keys(w.k)), used = callsOf(DSRC), missing = used.filter((m) => !have.has(m));
  ok(used.length >= 12 && missing.length === 0, `every keeper member the linked door calls (${used.length}) is one the REAL keeper exports`, missing);
  const REL = anchored(DSRC, "    let ids = []; try { ids = k.namedIds() || []; } catch { ids = []; }\n", "    let ids = []; try { ids = typeof k.named === 'function' ? k.named().map((p) => p.id) : []; } catch { ids = []; }\n", 'the release read');
  const rr = M.load('src/server/browser-peer-door.js', REL, 'named-read').create({ keeper: w.k, engine, bracket, log: quiet }).profiles({ link: { id: LINK }, conversation: { key: FACTS.key } });
  ok(rr.ok && rr.profiles.length === 0 && callsOf(REL).filter((m) => !have.has(m)).includes('named'), 'RED (the release\'s read of a member the keeper keeps to itself): browser.profiles answers NONE, and the export census names it', rr);
  w.k.shutdown();
}
// ═══ ⑦ ROW B-98ea UNIT 2b (主开发 r8725 / r8729): THE OWNER WATCHES A LINKED HOLDER — the keeper's two asks, the gate before the socket,
//     the relay of its own kind, watch only, its witness, the page ═══
console.log('⑦ unit 2b: the owner watches a linked holder — the keeper\'s asks, the one gate, the relay kind, watch only, the witness, the page');
{
  const { WebSocket, WebSocketServer } = require('ws');
  const http = require('node:http');
  const Bmod = require('../src/server/browser-stream.js');
  const SB = require('../src/browser-stream.js');
  const until = async (fn, ms = 3000, step = 20) => { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = null; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } };   // a wait's bound, never a verdict
  const HOLDER2 = 'bk-5eed0002', FACTS2 = { link: LINK, key: 'conv-b-0002', name: 'Researcher (its own name)' };
  const w = keeperOf(K, 'watch', { witness: { on: true } });
  w.k.setPeerHolders({ held: (bk) => bk === HOLDER || bk === HOLDER2, live: (bk, f) => (bk === HOLDER || bk === HOLDER2) && !!f && f.link === LINK });
  const at1 = await tryAttach(w.k, { profileId: w.own.id, browserKey: HOLDER, peer: FACTS });
  const at2 = await tryAttach(w.k, { profileId: w.own.id, browserKey: HOLDER2, peer: FACTS2 });
  ok(at1.ok && at2.ok, 'the premise: two linked holders of one link hold «Linked use» here (the real keeper, their own link\'s entry)', [at1, at2]);
  // THE KEEPER's TWO ASKS
  const tg = w.k.holderTargetFor(HOLDER, w.own.id);
  const refusals = { 'a key holding no lease there': w.k.holderTargetFor(LOCAL, w.own.id), 'a profile it does not hold': w.k.holderTargetFor(HOLDER, w.all.id), 'a profile that does not exist': w.k.holderTargetFor(HOLDER, 'bp-ffffffff'), 'a key of another shape': w.k.holderTargetFor('bk-zz', w.own.id) };
  ok(!!tg && tg.ok === true && tg.kind === 'attachment' && tg.holder === true && tg.holderKey === HOLDER && tg.browserKey === HOLDER && tg.profileId === w.own.id && tg.sessionName === 'vs-' + HOLDER && w.k.holderLive(HOLDER, w.own.id) === true
    && Object.values(refusals).every((r) => r && r.ok === false && (r.code === 'not_holding' || r.code === 'not-found')) && w.k.holderLive(HOLDER, w.all.id) === false,
    '(a) the keeper names the target of a holder\'s watch (the profile\'s browser as that holder\'s lease sees it, keyed by its key, never a session here) and its witness; a key with no lease there, a profile it does not hold or that does not exist are refused by name', { tg, refusals });
  w.k.setPeerHolders({ held: () => false, live: () => true });   // each word in a scene of its own: the record gone, whatever the live verdict says
  const unheld = w.k.holderTargetFor(HOLDER, w.own.id), unheldLive = w.k.holderLive(HOLDER, w.own.id);
  w.k.setPeerHolders({ held: (bk) => bk === HOLDER || bk === HOLDER2, live: (bk, f) => (bk === HOLDER || bk === HOLDER2) && !!f && f.link === LINK });
  ok(unheld.ok === false && unheld.code === 'not_holding' && unheldLive === false, '(a) a key the link engine no longer holds is no holder to watch, whatever lease is left and whatever its live verdict says', unheld);
  w.k.setPeerHolders({ held: (bk) => bk === HOLDER || bk === HOLDER2, live: () => false });
  const idle = w.k.holderTargetFor(HOLDER, w.own.id), idleLive = w.k.holderLive(HOLDER, w.own.id);
  w.k.setPeerHolders({ held: (bk) => bk === HOLDER || bk === HOLDER2, live: (bk, f) => (bk === HOLDER || bk === HOLDER2) && !!f && f.link === LINK });
  ok(idle.ok === false && idle.code === 'not_holding' && idleLive === false, '(a) r8932 (4): THE ENGINE\'s OWN RULE — a key it still holds but no longer calls live (its link gone, its facts another link\'s, past its idle bound) is no holder to watch either', idle);
  {
    const Kl = M.load('src/server/browser-keeper.js', anchored(KSRC, "    try { if (!ownerDrives(k, l.profileId) && (typeof peerHolders.live !== 'function' || !peerHolders.live(k, B.leasePeerOf(l)))) return null; } catch { return null; }   // r9069 (1): a holder the owner drives is in use; r8932 (4): the engine's OWN rule (the link stands, the facts match, the idle bound)\n", '', 'u2b-no-live-check'), 'u2b-no-live-check');
    const wl = keeperOf(Kl, 'watch-red-live'); await tryAttach(wl.k, { profileId: wl.own.id, browserKey: HOLDER, peer: FACTS });
    wl.k.setPeerHolders({ held: (bk) => bk === HOLDER, live: () => false });
    const r = wl.k.holderTargetFor(HOLDER, wl.own.id);
    ok(r.ok === true, 'RED (the keeper reading only that the record exists): a holder the engine no longer calls live is offered to watch — (a) reads it', r);
    wl.k.shutdown();
  }
  {
    const Ku = M.load('src/server/browser-keeper.js', anchored(KSRC, "    try { if (!peerHolders || typeof peerHolders.held !== 'function' || !peerHolders.held(k)) return null; } catch { return null; }\n", '', 'u2b-no-held-check'), 'u2b-no-held-check');
    const wu = keeperOf(Ku, 'watch-red'); await tryAttach(wu.k, { profileId: wu.own.id, browserKey: HOLDER, peer: FACTS });
    wu.k.setPeerHolders({ held: () => false, live: () => true });
    const r = wu.k.holderTargetFor(HOLDER, wu.own.id);
    ok(r.ok === true, 'RED (the keeper without the link engine\'s word): a key the link engine no longer holds is offered as a holder to watch — (a) reads it', r);
    wu.k.shutdown();
  }
  // THE BRIDGE over a stand-in upstream; the keeper's two asks are the REAL keeper's
  const upWss = new WebSocketServer({ port: 0, host: '127.0.0.1' }); await new Promise((r) => upWss.on('listening', r));
  const upPort = upWss.address().port; const ups = [];
  const upGot = [];
  upWss.on('connection', (ws) => { ups.push(ws); ws.on('message', (d) => upGot.push(String(d))); ws.send(JSON.stringify({ type: 'status', connected: true })); });
  let live = true; const fitAsks = [], leaseFns = [];
  const SK = {
    holderTargetFor: (k, p) => w.k.holderTargetFor(k, p), holderLive: (k, p) => live && w.k.holderLive(k, p),
    streamPortFor: async () => ({ ok: true, port: upPort, error: null, code: null }), inputStateFor: () => ({ input: 'agent' }),
    setFor: () => ({ attachments: [], handles: [], children: [] }), list: () => ({ profiles: [] }), noteViewers: () => { },
    tabOwnersFor: async () => ({ ok: true, owners: {} }), tabVisibilityFor: async () => ({ ok: true, visibility: 'visible' }), captureTabFor: async () => ({ ok: false, error: 'none here' }),
    setViewport: async (...a) => { fitAsks.push(a); return { ok: true }; }, noteViewport: (...a) => { fitAsks.push(a); }, setViewportFor: async (...a) => { fitAsks.push(a); return { ok: true }; },
    onLease: (fn) => { leaseFns.push(fn); return () => { }; },
  };
  let signIn = false; let clock8 = 1790000000000;
  const authed = (req) => !signIn || /(?:^|;\s*)vs=ok(?:;|$)/.test(String((req.headers && req.headers.cookie) || ''));
  const bridgeOf = (mod) => mod.create({ keeper: SK, activeSessions: new Map([['sess-a', { _browserKey: LOCAL, _browserEnv: ['AGENT_BROWSER_SESSION=vs-' + LOCAL], webuiId: 'sess-a' }]]), requestAuthed: authed, log: quiet, now: () => clock8 });
  const serve = async (bridge) => { const hs = http.createServer(); servers.push(hs); hs.on('upgrade', (req, sock, head) => bridge.handleUpgrade(req, sock, head)); await new Promise((r) => hs.listen(0, '127.0.0.1', r)); return hs.address().port; };
  const open = (port, query, headers = {}) => new Promise((resolve) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}${SB.STREAM_PATH}?${query}`, { headers }); const got = [];
    ws.on('message', (d) => { try { got.push(JSON.parse(d)); } catch { /* not ours */ } });
    ws.on('unexpected-response', (_q, res) => resolve({ status: res.statusCode, ws: null, got }));
    ws.on('open', () => resolve({ status: 101, ws, got })); ws.on('error', () => resolve({ status: 0, ws: null, got }));
  });
  const bridge = bridgeOf(Bmod); const port = await serve(bridge);
  const page = (p) => ({ Origin: `http://127.0.0.1:${p}` });
  const HQ = `holder=${HOLDER}&profile=${w.own.id}`;
  const BEARERS = { 'an agent\'s session': 'Bearer vsst_0000000000000001', 'a job\'s': 'Bearer jbt_0000000000000001', 'an automation key\'s': 'Bearer vsak_0000000000000001', 'a link\'s': 'Bearer vslk_0000000000000001', 'any other': 'Bearer x' };
  const gate = [];
  for (const on of [false, true]) {
    signIn = on; const cookie = on ? { Cookie: 'vs=ok' } : {};
    for (const [who, b] of Object.entries(BEARERS)) { const r = await open(port, HQ, { ...page(port), ...cookie, Authorization: b }); gate.push([on ? 'sign-in on' : 'sign-in off', who, r.status]); if (r.ws) r.ws.close(); }
    const bare = await open(port, HQ, { ...cookie }); gate.push([on ? 'sign-in on' : 'sign-in off', 'a client with no page headers', bare.status]); if (bare.ws) bare.ws.close();
    const site = await open(port, HQ, { ...cookie, 'Sec-Fetch-Site': 'cross-site', Origin: 'https://elsewhere.example' }); gate.push([on ? 'sign-in on' : 'sign-in off', 'another site\'s page', site.status]); if (site.ws) site.ws.close();
  }
  signIn = false;
  const mixed = await open(port, `${HQ}&session=sess-a`, { ...page(port), Authorization: BEARERS['an agent\'s session'] });
  gate.push(['sign-in off', 'the holder shape mixed with the session shape, with a bearer', mixed.status]); if (mixed.ws) mixed.ws.close();
  const sess = await open(port, 'session=sess-a', {});
  ok(gate.every(([, , st]) => st === 403) && sess.status === 101, `(b) THE ONE GATE before the socket opens, on the holder shape only: every bearer (${Object.keys(BEARERS).join(', ')}), a client with no page headers and another site's page get 403 — with sign-in on and off (${gate.length} asks); the session shape is unchanged (a header-less client still opens it with no sign-in)`, gate);
  if (sess.ws) sess.ws.close();
  {
    const BSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
    const Bu = M.load('src/server/browser-stream.js', anchored(BSRC, "      if (pressBearer(req.headers) || !pageVerdict(req.headers, own).ok) { socket.write('HTTP/1.1 403 Forbidden\\r\\n\\r\\n'); socket.destroy(); return; }\n", '', 'u2b-no-gate'), 'u2b-no-gate');
    const bu = bridgeOf(Bu); const pu = await serve(bu);
    const r = await open(pu, HQ, { Authorization: BEARERS['an agent\'s session'] });
    ok(r.status === 101, 'RED (the bridge without the gate): an agent\'s bearer opens the owner\'s watch of a linked holder — (b) reads it', r.status);
    if (r.ws) r.ws.close(); bu.shutdown();
  }
  // THE RELAY KIND, WATCH ONLY, THE WITNESS
  const v1 = await open(port, HQ, page(port)), v2 = await open(port, `holder=${HOLDER2}&profile=${w.own.id}`, page(port));
  const hello = await until(() => v1.got.find((m) => m.type === 'hello'), 3000);
  const keys = () => bridge.stats().map((r) => r.key);
  const k2 = await until(() => { const k = keys(); return k.includes(`holder:${HOLDER}|${w.own.id}`) && k.includes(`holder:${HOLDER2}|${w.own.id}`) ? k : null; }, 3000);
  const nope = await open(port, `holder=${LOCAL}&profile=${w.own.id}`, page(port));
  const nopeEnd = await until(() => nope.got.find((m) => m.type === 'status' && m.state === 'error'), 3000);
  ok(v1.status === 101 && !!hello && hello.linked === true && !!k2 && !!nopeEnd && nopeEnd.code === 'not_holding', '(c) THE RELAY OF ITS OWN KIND: two holders of one profile are two relays (holder:<key>|<profile>), the hello says linked, a key holding nothing there is refused by name', { k2, nopeEnd });
  // since unit 2c (r8718 line 3) Take over passes on a holder's window (⑧ judges it); WHILE WATCHING these stay refused by name — a dialog's
  // or a prompt's answer (the driving owner's only), a tab act, another tab's watch (r8932 (1)), a passkey's cancel and retry and the
  // picture's ticket (r8932 (2)) — and an input from a viewer who does not drive (refused by the same name: its verdict is no input)
  const WATCH_MSGS = [{ type: 'dialog-answer', accept: true }, { type: 'tab-act', act: 'close', targetId: 'x' }, { type: 'prompt-answer', id: 'p' },
    { type: 'watch-tab', targetId: 'A'.repeat(32) }, { type: 'passkey-cancel' }, { type: 'passkey-retry' }, { type: 'x-ticket' }];
  /** a holder's viewer on `br` sends every drive / answer / tab / ticket message and a pane report → what came back and what moved.
   *  主开发 r14965: the RED's answers never reach the count, so its wait ends on a fact, not on the 2 s: a ping sent after the messages is
   *  answered after the bridge has handled each of them (one socket, in order; it answers a message in the same turn). Neither the count
   *  nor the ping's answer in the bound: NOT FORMED, a harness line, never the leg's verdict (r14846) */
  const watchOnly = async (br, v, { red = false } = {}) => {
    const before = v.got.length, up0 = upGot.length;
    for (const m of WATCH_MSGS) v.ws.send(JSON.stringify(m));
    v.ws.send(JSON.stringify({ type: 'input', ev: { type: 'key', key: 'a' } }));
    v.ws.send(JSON.stringify({ type: 'fit', width: 800, height: 600, dpr: 1, visible: true, claim: true }));
    let handled = false; if (red) { v.ws.once('pong', () => { handled = true; }); v.ws.ping(); }
    const all = () => v.got.slice(before).filter((m) => m.type === 'refused');
    const came = await until(() => (handled || all().length >= WATCH_MSGS.length + 1 ? true : null), red ? 10000 : 2000);
    if (red && !came) ok(false, 'THE SCENE (d) RED NOT FORMED: neither its refusals nor the answer to the ping after its messages came in 10000 ms — a harness line, never the leg\'s verdict');
    await sleep(300);
    const refused = all(), named = refused.filter((m) => m.code === 'watch_only'), other = refused.filter((m) => m.code !== 'watch_only');
    const rel = br._relays.get(`holder:${HOLDER}|${w.own.id}`);
    return { refused: named.length, codes: [...new Set(named.map((m) => m.code))], inputRefused: other.length, fits: rel ? rel.fits.size : -1, upInputs: upGot.slice(up0).filter((x) => /"type":"(input|key|mouse|touch|text|insertText)"/.test(x)).length };
  };
  const wo = await watchOnly(bridge, v1);
  ok(wo.refused === WATCH_MSGS.length + 1 && wo.codes.join() === 'watch_only' && wo.inputRefused === 0 && wo.fits === 0 && wo.upInputs === 0, `(d) WHILE WATCHING: a dialog's answer, a tab act, a prompt's answer, another tab's watch (r8932 (1)), a passkey's cancel and retry, the picture's ticket (r8932 (2)) and an input (nobody here drives) — ${WATCH_MSGS.length + 1} messages — are each refused by name (watch_only); a pane report is ignored (no pane kept, the linked agent's page keeps its size); nothing of it reaches the browser`, wo);
  {
    const BSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
    const HEAD = "    if (isHolder(relay)) {   // row B-98ea unit 2b / 2c: a pane report is ignored";
    const blk = BSRC.slice(BSRC.indexOf(HEAD), BSRC.indexOf("\n    }\n", BSRC.indexOf(HEAD)) + 7);
    const Bw = M.load('src/server/browser-stream.js', anchored(BSRC, blk, '', 'u2b-no-watch-only'), 'u2b-no-watch-only');
    const bw = bridgeOf(Bw); const pw = await serve(bw);
    const vw = await open(pw, HQ, page(pw)); await until(() => vw.got.find((m) => m.type === 'hello'), 3000);
    const r = await watchOnly(bw, vw, { red: true });
    ok(r.refused < WATCH_MSGS.length || r.fits > 0, 'RED (the bridge without its holder block): a holder\'s window is no longer refused a tab act / another tab / a ticket, or keeps a pane — (d) reads it', r);
    if (vw.ws) vw.ws.close(); bw.shutdown();
  }
  bridge.closeForSession(null);
  const afterClose = keys().filter((k) => k.startsWith('holder:')).length;
  const s2 = await open(port, 'session=sess-a', {});
  await until(() => keys().some((k) => k.startsWith('sess-a|')), 3000);
  live = false; clock8 += 60000;
  for (const u of ups) { try { u.send(JSON.stringify({ type: 'status', connected: true })); } catch { /* gone */ } }
  const ended = await until(() => v1.got.find((m) => m.type === 'status' && m.state === 'ended'), 3000);
  const left = keys();
  ok(afterClose === 2 && !!ended && /use of this profile ended/.test(ended.error || '') && !left.some((k) => k.startsWith('holder:')) && left.some((k) => k.startsWith('sess-a|')),
    '(e) THE WITNESS: a session\'s close never ends a holder\'s watch; when the keeper no longer holds that lease the watch ends with its words, and a conversation\'s own relay beside it is untouched', { afterClose, ended, left });
  {
    const BSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
    const Bc = M.load('src/server/browser-stream.js', anchored(BSRC, 'if (r.sessionId === sessionId && !isHolder(r)) endRelay(r, 1001, why);', 'if (r.sessionId === sessionId) endRelay(r, 1001, why);', 'u2b-close-all'), 'u2b-close-all');
    live = true; const bc = bridgeOf(Bc); const pc = await serve(bc);
    const vc = await open(pc, HQ, page(pc)); await until(() => bc.stats().some((r) => r.key.startsWith('holder:')), 3000);
    bc.closeForSession(null);
    ok(!bc.stats().some((r) => r.key.startsWith('holder:')), 'RED (closeForSession without its guard): a session\'s close ends the owner\'s watch of a linked holder — (e) reads it');
    if (vc.ws) vc.ws.close(); bc.shutdown();
  }
  // r8932 (5): THE WATCH ENDS BY THE EVENT — the lease's own event, or an upstream that closed first — in the unit's words; no timer
  const ENDED = 'the linked VibeSpace\'s use of this profile ended';
  const BSRC5 = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
  /** a holder's watch on `br`, then `act` → the end it was told (null: none). 主开发 r14965: the words are sent before the socket's close, on
   *  that socket: a viewer closed without them is told nothing more, so the wait ends there (it was the red's whole 3 s); neither the words
   *  nor the close in the bound: NOT FORMED, a harness line (r14846) */
  const endBy = async (br, pp, act) => {
    live = true; const n0 = ups.length;
    const v = await open(pp, HQ, page(pp)); await until(() => v.got.find((m) => m.type === 'hello'), 3000); await until(() => ups.length > n0 ? true : null, 3000);
    let closed = false; if (v.ws) v.ws.once('close', () => { closed = true; });
    const told = () => v.got.find((m) => m.type === 'status' && m.state === 'ended') || null;
    const up0 = upGot.length; await act(ups[ups.length - 1]);
    if (!await until(() => (told() || closed ? true : null), 3000)) ok(false, 'THE SCENE (e) NOT FORMED: neither the watch\'s end nor its socket\'s close came in 3000 ms — a harness line, never the leg\'s verdict');
    const e = told();
    if (v.ws) { try { v.ws.close(); } catch { /* closed */ } }
    return { error: e ? e.error : null, upstreamSaid: upGot.length - up0 };
  };
  const byLease = (fns) => async () => { for (const fn of fns) fn({ kind: 'detach', browserKey: HOLDER, profileId: w.own.id }); };
  const byClose = async (u) => { live = false; u.close(); };
  {
    const fns0 = leaseFns.length; const b5 = bridgeOf(Bmod); const p5 = await serve(b5); const fns = leaseFns.slice(fns0);
    if (fns.length !== 1) ok(false, '(e) the stand-in keeper took the bridge\'s one lease handler', fns.length);
    const ev = await endBy(b5, p5, byLease(fns));
    const cl = await endBy(b5, p5, byClose);
    ok(ev.error === ENDED && cl.error === ENDED, '(e) r8932 (5): THE WATCH ENDS BY THE EVENT — the lease\'s own event ends it at once, with no upstream message and no timer, and an upstream that closes first while its holder is gone ends it too: both in the unit\'s own words', { ev, cl });
    b5.shutdown();
    const Bl = M.load('src/server/browser-stream.js', anchored(BSRC5, 'endRelay(r, 1000, isHolder(r) ? HOLDER_ENDED : ev.kind', 'endRelay(r, 1000, ev.kind', 'u2b-lease-words'), 'u2b-lease-words');
    const fl0 = leaseFns.length; const bl = bridgeOf(Bl); const pl = await serve(bl);
    const rl = await endBy(bl, pl, byLease(leaseFns.slice(fl0)));
    ok(rl.error !== ENDED, 'RED (the lease event without the holder\'s words): the watch ends saying a conversation no longer holds the profile — (e) reads it', rl);
    bl.shutdown();
    const Bx = M.load('src/server/browser-stream.js', anchored(BSRC5, 'endRelay(relay, 1001, isHolder(relay) && !holderAlive(relay) ? HOLDER_ENDED : null);', 'endRelay(relay, 1001, null);', 'u2b-close-words'), 'u2b-close-words');
    const bx = bridgeOf(Bx); const px = await serve(bx);
    const rx = await endBy(bx, px, byClose);
    ok(rx.error !== ENDED, 'RED (the upstream\'s close without the holder\'s words): the watch ends without saying the linked use ended — (e) reads it', rx);
    bx.shutdown(); live = true;
  }
  // r9069 (5): THE SEAM THE HEAVY LEG ALONE COVERED — the page's hand-back WITH A NOTE through the relay to the keeper; and a page dialog's
  // answer: the DRIVING owner's window may answer it, a second window of the same holder that does not drive is refused by name
  const BSRC9 = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8');
  const seam = async (mod) => {
    live = true; const hb = [];
    const SKn = { ...SK, inputStateFor: (k, p) => w.k.inputStateFor(k, p), takeover: (o) => w.k.takeover(o), handback: (o) => { hb.push(o); return w.k.handback(o); } };
    const bn = mod.create({ keeper: SKn, activeSessions: new Map(), requestAuthed: authed, log: quiet, now: () => clock8 });
    const pn = await serve(bn);
    const A = await open(pn, HQ, page(pn)), Bv = await open(pn, HQ, page(pn));
    await until(() => (A.got.find((m) => m.type === 'hello') && Bv.got.find((m) => m.type === 'hello') ? true : null), 3000);
    const a0 = A.got.length; A.ws.send(JSON.stringify({ type: 'takeover' }));
    const took = await until(() => A.got.slice(a0).find((m) => m.type === 'mode-ack' && m.ok), 3000);
    const b0 = Bv.got.length, a1 = A.got.length;
    Bv.ws.send(JSON.stringify({ type: 'dialog-answer', accept: true })); A.ws.send(JSON.stringify({ type: 'dialog-answer', accept: true }));
    await until(() => (Bv.got.slice(b0).some((m) => m.type === 'refused') && A.got.slice(a1).some((m) => m.type === 'dialog-ack' || m.type === 'refused') ? true : null), 3000);
    const bRefused = Bv.got.slice(b0).filter((m) => m.type === 'refused' && m.code === 'watch_only').length;
    const aAnswer = A.got.slice(a1).find((m) => m.type === 'dialog-ack' || m.type === 'refused') || null;
    const a2 = A.got.length; A.ws.send(JSON.stringify({ type: 'handback', note: 'pick the blue one' }));
    const back = await until(() => A.got.slice(a2).find((m) => m.type === 'mode-ack' && m.ok), 3000);
    for (const v of [A, Bv]) if (v.ws) { try { v.ws.close(); } catch { /* closed */ } }
    bn.shutdown();
    return { took: !!took, back: !!back, bRefused, aAnswer: aAnswer && aAnswer.type, aCode: aAnswer && aAnswer.code, note: hb.length ? hb[hb.length - 1].note || null : null };
  };
  const sm = await seam(Bmod);
  ok(sm.took && sm.back && sm.note === 'pick the blue one', '(g) r9069 (5): THE PAGE\'s HAND-BACK WITH A NOTE crosses the relay to the keeper (the note on the keeper\'s hand-back; the heavy leg no longer the only one)', sm);
  ok(sm.bRefused === 1 && sm.aAnswer === 'dialog-ack', '(g) a page dialog\'s answer: the DRIVING owner\'s window answers it (its ack), a second window of the same holder that does not drive is refused watch_only', sm);
  const smr = await seam(M.load('src/server/browser-stream.js', anchored(BSRC9, "      if (isHolder(relay)) relay.handbackNote = typeof msg.note === 'string' && msg.note.trim() ? msg.note.slice(0, 500) : null;   // row B-98ea unit 2c (r8718 line 4): the owner's note rides THIS press (handbackFor takes it once)\n", '', 'u2c-f-seam'), 'u2c-f-seam'));
  ok(smr.back && smr.note === null, 'RED (the bridge without the note\'s line): the hand-back crosses with no note — (g) reads it', smr);
  for (const v of [v1, v2, s2, nope]) if (v.ws) { try { v.ws.close(); } catch { /* closed */ } }
  bridge.shutdown(); upWss.close(); w.k.shutdown();
  // THE PAGE (the client): the holder shape, no control that drives, «Watch» on the owner's row, the replay; its words in zh and ja
  const LW = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8'), TV = fs.readFileSync(path.join(REPO, 'src/lib/browser-trace-view.js'), 'utf8');
  const pins = {
    'the holder shape': LW.includes("LK ? new URLSearchParams({ holder: LK.key })"),
    '2c: Take over and Hand back stand, the hand-back says the linked agent is not told': !LW.includes("takeBtn.style.display = 'none'; handBtn.style.display = 'none';") && LW.includes("    if (LK) handBtn.title = t('Hand back — the agent of {name} is not told; it finds out at its next command', { name: LK.name || '?' });"),
    '2c: «Hand back with a note…» on a linked holder while the owner drives, its note riding the hand-back': LW.includes("    const show = (LK ? (st.mode === 'takeover' && st.mine) :") && LW.includes("      send({ type: 'handback', ...(String(ln).trim() ? { note: String(ln).slice(0, 500) } : {}) });"),
    'the opener': LW.includes('export function openBrowserLinked(app, { profileId, key,'),
    'the replay': LW.includes("(spec.linked ? app.openBrowserLinked({ profileId: spec.profileId, key: spec.linked, who: spec.who || '', name: spec.name || '', syncId }) :"),
    'r8932 (3): who and name kept in the open spec': LW.includes("openSpec: { action: 'openBrowserLive', profileId, linked: key, who: who || '', name: name || '' }"),
    'r8932 (1): no tab row in the watch': LW.includes('const show = !LK && '),
    'r8932 (1): no Tabs pane in the watch': LW.includes("  if (LK) tabsBtn.style.display = 'none';") && LW.includes('tabsBtn.onclick = () => { if (LK) return;'),
    'r8932 (2): no picture ticket in the watch': LW.includes('    if (LK) { if (xp.view) unmountX();') && LW.includes("t('This browser draws on its own display — the watch shows the page’s own picture of the tab, never the display')"),
    '2c: the link\'s row says a hand-back never told': /'A hand-back to \{who\} was never told — its holder ended first \(\{time\}\)', v\)/.test(TV) && /const v = \{ who: String\(u\.name \|\| '\?'\)/.test(TV),
    'r20201: a hand-back that waits says whether it was sent': /h\.noteSent \? t\('Your hand-back was sent to \{who\} — receipt not confirmed yet/.test(TV),
    '«Watch» on the owner\'s holder row': TV.includes("const watch = btn(t('Watch'), null, 'bprof-linked-watch');") && TV.includes('app.openBrowserLinked?.({ profileId: p.profileId, key: h.browserKey,'),
  };
  const ZH = fs.readFileSync(path.join(REPO, 'src/lib/i18n-zh.js'), 'utf8'), JA = fs.readFileSync(path.join(REPO, 'src/lib/i18n-ja.js'), 'utf8');
  const WORDS = ['Watch', 'Watching', '{label} · watching {who} of {name}', 'Watching {who} of {name} use this profile — Take over to drive it', 'Hand back — the agent of {name} is not told; it finds out at its next command', 'Hand back — the agent of {name} reads it with its next command', 'A note for that agent (optional, up to 500 characters). Nothing is sent now; it is told with its next command', 'At most 500 characters — this note has {n}', 'A hand-back to {who} was sent — receipt was never confirmed ({time})', 'A hand-back to {who} was sent — its VibeSpace is an older version and cannot confirm receipt ({time})', 'An earlier hand-back to {who} was not confirmed — later ones took its place ({time})', '{who} has not been told of your hand-back yet — it is sent with its next command ({time})', 'Your hand-back was sent to {who} — receipt not confirmed yet ({time})', 'A hand-back to {who} was never told — its holder ended first ({time})', 'This browser draws on its own display — the watch shows the page’s own picture of the tab, never the display'];
  const has = (src, k) => src.includes(`"${k}":`) || src.includes(`'${k}':`);
  const missing = WORDS.filter((k) => !has(ZH, k) || !has(JA, k));
  ok(Object.values(pins).every(Boolean) && missing.length === 0, `(f) THE PAGE: ${Object.keys(pins).join(', ')}; its ${WORDS.length} words in zh and ja`, { pins, missing });
}
// ═══ ⑧ ROW B-98ea UNIT 2c (r8718 lines 3 and 4): THE OWNER DRIVES A LINKED HOLDER — the takeover, each input while the owner drives and the
// hand-back are the holder's USE (told to the link engine through the door: the idle bound runs from the owner's last act); a hand-back
// wakes nobody (a lease with peer facts counts no wake; the event is marked `peer` for the announcer). REDs: the keeper without the mark,
// without the no-wake branch, without the input's note; the door without its create-time arm ═══
console.log('⑧ unit 2c: the owner\'s driving of a linked holder is its use; its hand-back wakes nobody');
{
  const KS = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const DSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-peer-door.js'), 'utf8');
  /** one keeper world: a linked holder's lease and a conversation's own beside; the door armed over an engine stand-in → what each act reached */
  const drive = async (Kmod, tag, Dmod = null) => {
    const w8 = keeperOf(Kmod, tag, { witness: { on: true } });
    const at = await tryAttach(w8.k, { profileId: w8.own.id, browserKey: HOLDER, peer: FACTS });
    const loc = await tryAttach(w8.k, { profileId: w8.all.id, browserKey: LOCAL });
    const engineUses = [], uses = [], evs = [];
    const door = (Dmod || require(path.join(REPO, 'src/server/browser-peer-door.js'))).create({ keeper: () => w8.k, engine: { holderUsed: (bk) => { engineUses.push(bk); return true; } }, log: quiet });
    w8.k.onHolderUse((u) => uses.push({ ...u })); w8.k.onInput((ev) => evs.push(ev));
    const tk = w8.k.takeover({ browserKey: HOLDER, profileId: w8.own.id, viewerId: 7, holderAlive: true });
    const n0 = uses.length;
    w8.k.noteUserInput(HOLDER, w8.own.id); w8.k.noteUserInput(HOLDER, w8.own.id);
    const n1 = uses.length;
    clock += 61000; w8.k.noteUserInput(HOLDER, w8.own.id);
    const n2 = uses.length;
    const wakes = w8.k.handbackWakesFor(HOLDER, w8.own.id);
    const hb = w8.k.handback({ browserKey: HOLDER, profileId: w8.own.id, viewerId: 7, cause: 'explicit', note: 'pick the blue one' });
    const n3 = uses.length;
    // r8718 line 5: A RESTART ENDS THE PAUSE — the stream's shutdown ends every relay, and a relay in takeover hands back `viewer-left`
    // (src/server/browser-stream.js endRelay): that hand-back of a linked holder is marked and noted like a pressed one
    const tk2 = w8.k.takeover({ browserKey: HOLDER, profileId: w8.own.id, viewerId: 9, holderAlive: true });
    const n4 = uses.length;
    const hv = w8.k.handback({ browserKey: HOLDER, profileId: w8.own.id, viewerId: 9, cause: 'viewer-left' });
    const leftEv = evs.filter((e) => e.kind === 'handback' && e.browserKey === HOLDER).pop() || {};
    const left = { ok: !!(tk2.ok && hv.ok), peer: !!leftEv.peer, cause: leftEv.cause || null, noted: uses.length === n4 + 1 };
    const tl = w8.k.takeover({ browserKey: LOCAL, profileId: w8.all.id, viewerId: 8, holderAlive: true });
    const localWakes = w8.k.handbackWakesFor(LOCAL, w8.all.id), nLocal = uses.length;
    const hl = w8.k.handback({ browserKey: LOCAL, profileId: w8.all.id, viewerId: 8, cause: 'explicit', note: 'not a linked one' });
    const ev = (kind, bk) => evs.find((e) => e.kind === kind && e.browserKey === bk) || null;
    w8.k.shutdown();
    return { premise: at.ok && loc.ok && tk.ok && hb.ok && tl.ok && hl.ok, armed: door._useArmed(), n0, n1, n2, n3, nLocal, wakes, localWakes, engineUses: engineUses.length, engineKeys: [...new Set(engineUses)],
      left, peerTake: !!(ev('takeover', HOLDER) || {}).peer, peerBack: !!(ev('handback', HOLDER) || {}).peer, noteHolder: (ev('handback', HOLDER) || {}).note || null, noteLocal: (ev('handback', LOCAL) || {}).note || null, localPeer: !!(ev('takeover', LOCAL) || {}).peer || !!(ev('handback', LOCAL) || {}).peer, uses };
  };
  const g = await drive(K, 'drive');
  ok(g.premise, 'the premise: a linked holder\'s lease and a conversation\'s own lease beside it; a takeover and a hand-back of each', g);
  ok(g.peerTake && g.peerBack && !g.localPeer && g.n0 === 1 && g.n3 === 3,
    '(a) a linked holder\'s takeover and hand-back are marked `peer` and are its use (noted at once, each); a conversation\'s own lease beside is neither', g);
  ok(g.n1 === 1 && g.n2 === 2 && g.uses.every((u) => u.browserKey === HOLDER),
    '(b) an input while the owner drives is the holder\'s use — at most ONE note a minute (two inputs at once: one note; a minute later: the next)', g);
  ok(g.wakes === 0 && g.localWakes === 1, '(c) a hand-back of the linked holder counts NO wake (its agent lives on the other VibeSpace); the conversation\'s own counts its one', g);
  ok(g.left.ok && g.left.peer && g.left.cause === 'viewer-left' && g.left.noted, '(f) r8718 line 5: the hand-back a restart makes (the stream\'s shutdown: `viewer-left`) of a linked holder is marked `peer` and noted as its use like a pressed one (the door keeps it on the holder\'s record, ⑮b)', g.left);
  ok(g.noteHolder === 'pick the blue one' && g.noteLocal === null, '(e) r8718 line 4: the owner\'s note rides the LINKED hand-back\'s event (the door keeps it on the holder\'s record); a conversation\'s own hand-back carries none', g);
  ok(g.armed && g.engineUses === g.uses.length && g.uses.length === 5 && g.engineKeys.join() === HOLDER, '(d) THE DOOR carries each note to the link engine (armed at its create: the owner may take over before any ask) — the holder\'s key only', g);
  const r1 = await drive(M.load('src/server/browser-keeper.js', anchored(KS, "    if (ev && (ev.kind === 'takeover' || ev.kind === 'handback') && peerLeaseOf(ev.browserKey, ev.profileId)) { ev = { ...ev, peer: true }; noteHolderUse(ev.browserKey, ev.profileId, { force: true }); }\n", '', 'u2c-no-mark'), 'u2c-no-mark'), 'drive-red-mark');
  ok(!r1.peerTake || r1.n0 !== 1, 'RED (the keeper without the peer mark): the takeover is neither marked nor noted — (a) reads it', r1);
  const r2 = await drive(M.load('src/server/browser-keeper.js', anchored(KS, "    if (peerLeaseOf(browserKey, profileId)) return 0;   // row B-98ea unit 2c (line 4): a linked holder's agent is never woken by a hand-back\n", '', 'u2c-wakes'), 'u2c-wakes'), 'drive-red-wakes');
  ok(r2.wakes !== 0, 'RED (handbackWakesFor without its peer branch): the linked hand-back counts a wake — (c) reads it', r2);
  const r3 = await drive(M.load('src/server/browser-keeper.js', anchored(KS, "    noteHolderUse(browserKey, profileId);   // row B-98ea unit 2c (line 3): the owner's input on a linked holder's tab is its use (a minute's note)\n", '', 'u2c-no-input'), 'u2c-no-input'), 'drive-red-input');
  ok(r3.n2 === r3.n1, 'RED (noteUserInput without the holder\'s note): the owner\'s input is no use — (b) reads it', r3);
  const r4 = await drive(K, 'drive-red-door', M.load('src/server/browser-peer-door.js', anchored(DSRC, '\n  armUse();\n', '\n', 'u2c-door-arm'), 'u2c-door-arm'));
  ok(!r4.armed && r4.engineUses === 0, 'RED (the door armed only at an ask): an owner\'s takeover before any ask is never told to the engine — (d) reads it', r4);
  // r9069 (1): A HOLDER THE OWNER DRIVES IS IN USE — the person's takeover idle setting at never, a takeover, the engine no longer calling
  // the holder live (31 minutes on, no input), a reconcile: the lease STANDS, and the owner's window is not ended («use ended»)
  const KS9 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
  const drivenKept = async (Kmod, tag) => {
    const witness = { on: true };
    const w9 = keeperOf(Kmod, tag, { witness, settings: { 'browser.takeoverIdleMs': 0 } });
    await tryAttach(w9.k, { profileId: w9.own.id, browserKey: HOLDER, peer: FACTS });
    const tk = w9.k.takeover({ browserKey: HOLDER, profileId: w9.own.id, viewerId: 7, holderAlive: true });
    witness.on = false; clock += 31 * 60000;
    w9.k.reconcile({ graceMs: 120000 }); clock += 121000; w9.k.reconcile({ graceMs: 120000 });
    const kept = (w9.k.leasesFor(HOLDER) || []).some((l) => l.profileId === w9.own.id), watchLive = w9.k.holderLive(HOLDER, w9.own.id);
    w9.k.shutdown();
    return { tk: !!tk.ok, kept, watchLive };
  };
  const d9 = await drivenKept(K, 'driven');
  ok(d9.tk && d9.kept && d9.watchLive, '(1) r9069: A HOLDER THE OWNER DRIVES IS IN USE — the takeover idle setting at never, 31 minutes with no input, the engine no longer calling it live: the reconcile keeps the lease and the owner\'s window lives', d9);
  const d9r = await drivenKept(M.load('src/server/browser-keeper.js', anchored(KS9, "if (lp && (unread || ownerDrives(l.browserKey, l.profileId) || peerHolders.live(l.browserKey, lp))) out.add(l.browserKey);", "if (lp && (unread || peerHolders.live(l.browserKey, lp))) out.add(l.browserKey);", 'the live keys without the owner\'s drive'), 'u2c-f-drive'), 'driven-red');
  ok(!d9r.kept, 'RED (the live keys without the owner\'s drive, as 2c had them): an owner reading half an hour loses the lease — (1) reads it', d9r);
}
// ═══ ⑨ ROW B-98ea UNIT 2c (r8718 line 1, moved from 2b): THE HOLDER TAP — the REAL recorder over a stand-in keeper and bridge: a linked
// holder's attach arms its tap on its own relay (holder:<key>|<profile>), its detach lets it go; a key the keeper does not call a live
// holder arms nothing; a browser that stops lets it go. RED: the recorder without its holder branch ═══
console.log('⑨ unit 2c: the holder tap — a linked holder\'s acts recorded in the person\'s own tap\'s shape');
{
  const TSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-trace.js'), 'utf8');
  /** the recorder `Tmod` over stand-ins → what the bridge was asked */
  const tapRun = async (Tmod, tag) => {
    const fns = [], tapped = [], untapped = [];
    const PID = 'bp-0000a002';
    const keeper = { onLease: (fn) => { fns.push(fn); return () => { }; }, holderLive: (bk, pid) => bk === HOLDER && pid === PID, profile: (id) => ({ id, label: 'Linked use' }), leasesOn: () => [], _reg: () => ({ leases: [], browsers: {}, profiles: [] }) };
    const bridge = { _relays: new Map(), broadcastTo: () => 0, tapHolder: async (hk, pid, fn) => { tapped.push(`${hk}|${pid}`); return { ok: true, key: `holder:${hk}|${pid}`, untap: () => untapped.push(`${hk}|${pid}`), target: { kind: 'attachment', holder: true, profileId: pid, holderKey: hk, browserKey: hk } }; } };
    const D = path.join(ROOT, 'trace-' + tag); fs.mkdirSync(D, { recursive: true });
    const tr = Tmod.create({ dataDir: D, homeDir: HOME, keeper, bridge, serverSetting: () => undefined, broadcast: () => { }, log: quiet });
    tr.install();
    const emit = async (ev) => { for (const fn of fns) { try { await fn(ev); } catch { /* the recorder's own */ } } };
    await emit({ kind: 'attach', browserKey: HOLDER, profileId: PID, sessionId: null });
    await emit({ kind: 'attach', browserKey: LOCAL, profileId: PID, sessionId: null });   // no live holder: nothing
    const armed = tapped.slice();
    await emit({ kind: 'detach', browserKey: HOLDER, profileId: PID, sessionId: null });
    const afterDetach = untapped.slice();
    await emit({ kind: 'attach', browserKey: HOLDER, profileId: PID, sessionId: null });
    await emit({ kind: 'browser-stopped', profileId: PID });
    try { tr.shutdown(); } catch { /* */ }
    return { armed, afterDetach, untapped: untapped.slice(), tapped: tapped.slice() };
  };
  const g = await tapRun(require(path.join(REPO, 'src/server/browser-trace.js')), 'u2c');
  ok(g.armed.join() === `${HOLDER}|bp-0000a002` && g.afterDetach.join() === `${HOLDER}|bp-0000a002` && g.tapped.length === 2 && g.untapped.length === 2,
    '(a) a linked holder\'s attach arms ITS tap (its own relay), a key no live holder carries arms nothing; its detach lets the tap go; armed again, a browser that stops lets it go', g);
  const r = await tapRun(M.load('src/server/browser-trace.js', anchored(TSRC, " : ev.browserKey && holderLeaseLive(ev.browserKey, ev.profileId) ? watchHolder({ holderKey: ev.browserKey, profileId: ev.profileId }).catch(() => null) : null;", ' : null;', 'u2c-no-holder-tap'), 'u2c-no-holder-tap'), 'u2c-red');
  ok(r.tapped.length === 0, 'RED (the recorder that arms only a conversation\'s tap): a linked holder\'s acts are never recorded — (a) reads it', r);
  const BS = fs.readFileSync(path.join(REPO, 'src/server/browser-stream.js'), 'utf8'), LW8 = fs.readFileSync(path.join(REPO, 'src/lib/browser-live-window.js'), 'utf8');
  // r9069 (5): A HOLDER's STEP NEVER RIDES THE PROFILE-WIDE SEND — by behaviour: one step through each tap (the person's own as its
  // control), the bridge's profile-wide `broadcastTo` counted; (c): THE BOX PROBE of a holder's target action runs on the holder's OWN
  // session over its scoped road (keeper.leaseCliOpts(profile, holderKey), the runtime's namespace = the target's) — the target as the
  // keeper's PURE holderTarget makes it, carried whole by tapHolder
  const SBP = require(path.join(REPO, 'src/browser-stream.js'));
  const stepRun = async (Tmod, kind, tag) => {
    let tclock = Date.UTC(2026, 11, 5, 12, 0, 0), tapFn = null; const sends = [], cliAsks = [], execs = [];
    const PID9 = 'bp-0000a002', HUMAN = 'hu-5eed00b2';
    const ht = SBP.holderTarget({ holderKey: HOLDER, profileId: PID9, label: 'Linked use' });
    const keeper = { onLease: () => () => { }, holderLive: (bk, pid) => bk === HOLDER && pid === PID9, profile: (id) => ({ id, label: 'Linked use' }), leasesOn: () => [], jobOf: () => null,
      _reg: () => ({ leases: [], browsers: {}, profiles: [] }), leaseCliOpts: (pid, bk) => { cliAsks.push([pid, bk]); return { session: 'vs-' + bk, extraEnv: {} }; } };
    const bridge = { _relays: new Map(), broadcastTo: (...a) => { sends.push(a); return 1; },
      tapHolder: async (hk, pid, fn) => { tapFn = fn; return { ok: true, key: `holder:${hk}|${pid}`, untap: () => { }, target: { kind: 'attachment', holder: true, profileId: pid, holderKey: hk, browserKey: hk, ns: ht.ns, sessionName: ht.sessionName } }; },
      tapHuman: async (key, fn) => { tapFn = fn; return { ok: true, key: 'human:' + key, untap: () => { }, target: { kind: 'human', profileId: PID9, key, browserKey: key } }; } };
    const runtime = { exec: async (ns, argv) => { execs.push({ ns, argv }); return { ok: true, json: { success: true, data: { x: 1, y: 2, width: 3, height: 4 } } }; } };
    const D = path.join(ROOT, 'trace-step-' + tag); fs.mkdirSync(D, { recursive: true });
    const tr = Tmod.create({ dataDir: D, homeDir: HOME, keeper, bridge, runtime, serverSetting: () => undefined, broadcast: () => { }, log: quiet, now: () => tclock });
    const armed = kind === 'holder' ? await tr.watchHolder({ holderKey: HOLDER, profileId: PID9 }) : await tr.watchHuman({ key: HUMAN, profileId: PID9 });
    if (!armed || !armed.ok || !tapFn) { try { tr.shutdown(); } catch { } return { armed: false }; }
    const frame = (n) => ({ type: 'frame', seq: n, data: Buffer.from('frame-' + n).toString('base64'), metadata: { deviceWidth: 800, deviceHeight: 600, pageScaleFactor: 1, offsetTop: 0, scrollOffsetX: 0, scrollOffsetY: 0 } });
    tapFn(frame(1), '', null);
    tclock += 1000; tapFn({ type: 'command', id: 'c1', action: 'click', params: { selector: '@e1' } }, '', null);
    tclock += 50; tapFn({ type: 'result', id: 'c1', success: true, data: {} }, '', null);
    await new Promise((res) => setImmediate(res)); await new Promise((res) => setTimeout(res, 0));
    tclock += 450; tapFn(frame(2), '', null);
    for (let i = 0; i < 20 && !execs.length; i++) await new Promise((res) => setTimeout(res, 10));   // the probe's own answer (a promise)
    await new Promise((res) => setTimeout(res, 20));
    try { tr.shutdown(); } catch { /* */ }
    return { armed: true, sends: sends.length, cliAsks, execs };
  };
  const TRM = require(path.join(REPO, 'src/server/browser-trace.js'));
  const hs = await stepRun(TRM, 'holder', 'h'), us = await stepRun(TRM, 'human', 'u');
  ok(hs.armed && us.armed && hs.sends === 0 && us.sends >= 1, `(c) r9069 (5): a holder's step never rides the profile-wide send — by behaviour (the holder's ${hs.sends}, the person's own ${us.sends})`, { hs, us });
  ok(hs.cliAsks.some(([pid, bk]) => pid === 'bp-0000a002' && bk === HOLDER) && hs.execs.length >= 1 && hs.execs[0].ns === SBP.holderTarget({ holderKey: HOLDER, profileId: 'bp-0000a002', label: 'x' }).ns && hs.execs[0].argv[0] === 'get' && hs.execs[0].argv[1] === 'box',
    '(d) r9069 (c): a holder step\'s box probe runs on the holder\'s OWN session over its scoped road (leaseCliOpts(profile, holderKey), the target\'s namespace) — never the default session over the raw address', { cliAsks: hs.cliAsks, execs: hs.execs });
  ok(BS.includes('holderKey: target.holderKey, browserKey: target.browserKey, ns: target.ns, sessionName: target.sessionName } };'), '(d) the bridge\'s tapHolder carries the keeper\'s target whole (ns, sessionName) — the recorder\'s probe reads them');
  ok(BS.includes('  async function tapHolder(holderKey, profileId, fn) {') && BS.includes('tap, tapHuman, tapHolder, broadcastTo')
    && TSRC.includes("      if (!tp.childKey && !tp.holder && !(bs && bs.until)) { try { bridge?.broadcastTo?.(tp.sessionId, tp.profileId,")
    && LW8.includes('createTraceTimeline(app, { sessionId, browserKey: H ? H.key : LK ? LK.key : null, reload: () => syncTrace() })'),
    '(b) the bridge\'s tapHolder (the person\'s tap\'s shape, by the keeper\'s holderTargetFor); a holder\'s step never rides the profile-wide sessionless send; the holder window\'s Actions pane reads that holder\'s steps by its key');
}
reapAll();
console.log('the stand-ins answer in the real shape, both ways (主开发 r7813 (2), r7853 (4))');
{
  const ms = mediatorStandIn();
  const TW = [
    { what: 'the wiring\'s taskIdsForKey', file: 'src/server/mounts-plugins-wiring.js', at: '      taskIdsForKey: (bk) => {', answer: taskIdsStandIn(LOCAL), required: ['ids', 'unreadable'] },
    { what: 'mediator.grantFor', file: 'src/server/cdp-mediator.js', at: '  async function grantFor({ profileId, browserKey,', answer: await ms.grantFor({}), required: ['token', 'url', 'httpBase', 'view'] },
    { what: 'mediator.urlFor', file: 'src/server/cdp-mediator.js', at: '  function urlFor(profileId, browserKey) {', answer: ms.urlFor(), required: [] },
  ];
  const p = standInTwins(REPO, TW);
  ok(p.length === 0, `THE STAND-INS' TWINS, BOTH WAYS: ${TW.length} answers typed by hand (${TW.map((x) => x.what).join(' · ')}); 4 more no leg reaches answer nothing (a call throws by name)`, p);
}
clearInterval(KEEP);   // r12579 F9: the legs are done — the loop is the suite's to end
report();
