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
if (a === 'open') { let s = read(); if (!(s && alive(s.pid))) { const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); s = { pid: c.pid, id: PI.identityOf(c.pid), profile: process.env.AGENT_BROWSER_PROFILE || null }; writeState(s); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s }) + '\\n'); } out({ success: true, data: { url: b } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:${DEAD_CDP}/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'get' && b === 'box') { out({ success: true, data: { x: 10, y: 20, width: 100, height: 30 } }); process.exit(0); }
if (a === 'record') { fs.appendFileSync(path.join(st, 'records.log'), JSON.stringify({ argv, ns, session: process.env.AGENT_BROWSER_SESSION || null }) + '\\n'); out({ success: true, data: {} }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (s && alive(s.pid) && s.id && PI.signalIdentity(s.id, 'SIGKILL').ok) closed = 1; try { fs.unlinkSync(f); } catch { } out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + process.argv.slice(2).join(' ') }); process.exit(1);
`, { mode: 0o755 });
const launches = () => { try { return fs.readFileSync(path.join(AB_STATE, 'launches.log'), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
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
function keeperOf(Kmod, tag, { witness = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const rtEnv = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME };
  const peerHolders = { held: (bk) => bk === HOLDER, live: (bk, f) => !!(witness && witness.on && bk === HOLDER && f && f.link === LINK) };
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: () => undefined, serverNotice: null, getTelemetry: () => null,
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
  const REL = anchored(KSRC, 'conversationKeys: linked ? null : keysOfKey(browserKey), peer: linked ? peer : null });', 'conversationKeys: keysOfKey(browserKey) });', 'the release attach: the key read as a conversation');   // stale-pins: kept — the release's attach, planted back as the RED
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
  const rtEnv = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME };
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
  ok(c.attached && !!c.tabList && c.tabList.cdp === GRANT && c.tabList.ns === null && !!c.tabList.namespace && c.tabList.namespace !== 'vs-bp-0000a009', 'A MEDIATED lease\'s current tab is read under its OWN mediated view (its grant\'s address, its own namespace) — never the raw endpoint', c);
  const REL = anchored(KSRC, "    } else o = await leaseCliOpts(p.id, bk);\n", "    } else o = await leaseCliOpts(p.id, bk);\n    if (isMediated(p)) { o = await leaseCliOpts(p.id, bk); ns = nsOf(p.id); }\n", 'the release read: the raw endpoint under the lease session');   // the release's read (leaseCliOpts on every road), planted as the RED
  const r = await mediatedTab(M.load('src/server/browser-keeper.js', REL, 'raw-tab'), 'med-red');
  ok(r.attached && !!r.tabList && r.tabList.cdp !== GRANT && /^ws:\/\/127\.0\.0\.1:\d+\/devtools\/browser\//.test(String(r.tabList.cdp)), 'RED (the release\'s read: leaseCliOpts on the mediated road): the tab list is asked over the RAW endpoint under the lease\'s session', r);
}

console.log('⑦ the scope road in the REAL keeper (主开发 r7319 M6): a linked holder is handed the scoped address only');
/** ONE keeper with a mediating proxy stand-in and three profiles a link's row admits: on this computer, instance-shared, paired */
async function scopeWorld(Kmod, tag, { grantsSeen = null } = {}) {
  const D = path.join(ROOT, 'data-' + tag); fs.mkdirSync(D, { recursive: true });
  const rtEnv = { FAKE_AB_STATE: AB_STATE, PATH: PATH_ENV, HOME };
  const rt0 = F.createBrowserRuntime({ env: rtEnv }), calls = [];
  const rt = { ...rt0, exec: async (ns, argv, opts) => { calls.push({ ns, argv: [...argv], env: (opts && opts.extraEnv) || {}, timeout: opts && opts.timeout }); return rt0.exec(ns, argv, opts); } };
  const peerHolders = { held: (bk) => bk === HOLDER, live: (bk, f) => bk === HOLDER && !!f && f.link === LINK };
  const k = Kmod.create({ dataDir: D, homeDir: HOME, env: () => rtEnv, broadcast: () => { }, serverSetting: () => undefined, serverNotice: null, getTelemetry: () => null,
    liveKeys: () => new Set([LOCAL]), runtime: rt, facts: F.createBrowserFacts({ env: rtEnv }), log: quiet, now, install: false, peerHolders,
    mediator: grantsSeen ? new Proxy(mediatorStandIn(), { get: (t, k) => (k === 'grantFor' ? async (o) => { grantsSeen.push({ browserKey: o.browserKey, targetIds: [...(o.targetIds || [])] }); return t.grantFor(o); } : t[k]) }) : mediatorStandIn(),
    taskIdsForKey: taskIdsStandIn });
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
report();
