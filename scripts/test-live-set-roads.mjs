#!/usr/bin/env node
// THE REMOVERS ON THE RESTORE's OWN FACT (主开发 r10903 (2) / r10918, lane hub-loop-stalls; src/server/boot-restore.js roadOf / openRoads /
// onRoadClosed / whenRoadsKnown). A remover that reads the live set judges a conversation only once THAT conversation's own road into the
// live set is closed: a survivor of this hub at the restore's last batch and its own late registration; a paired machine's conversation
// at its machine's own answer at the re-adoption. Not known (the probe pass still held, the restore not reached): every road open.
//   ① BEFORE THE RESTORE's LAST BATCH (主开发 r11153 F7: said as what it proves): the roads read «not known» because the restore has not
//      run — the probe pass in flight then (its fuser answers after a second) changes nothing the asserts read. The per-session pool
//      links' sweep (src/accounts.js sweepSessionPoolLinks) and the window leases' boot drop (src/server/window-targets-engine.js),
//      asked on the roads, remove nothing. RED the same calls with no road: every link unlinked, every lease dropped — the live set is
//      empty then (a contrast inside this tip; the release ran its sweep after the restore's first batch — ② is the release's red).
//   ② A PAIRED MACHINE's CONVERSATION BEFORE ITS RE-ADOPTION (its record `<sock>.json.orphan`, its machine not asked yet): once the
//      restore ran, the local survivors' roads are closed, its road stays open («machine») and its browser key is among the open ones
//      — its link and its lease kept, while a conversation that is gone (no socket, no record) is judged and removed. RED this tip's
//      calls: its link unlinked and its lease dropped too.
//   (the late road — a survivor listed under its socket's name — is held in test-restore-reads ③; the try recovery in
//    test-pool-mark-proof-roads, the restart cell's roads — 主开发 r11343)
//   ③ THE CENSUS (r10918 (4), r11153 F6 / F7): every timer server.js arms and every step of the listen that reads the live set and can
//      remove, end, unlink or drop is a row — on the roads' fact, or named with why it cannot be reached; a timer line of server.js with
//      no row is red, and so is a row whose pin is gone; every read of the live set in the removers' files (server.js, src/server/*,
//      src/ws-*, src/accounts.js) is counted by a search and named per file — a new one (a planted remover) is red.
//   (主开发 r11153 — the follow: A ROAD IS OPEN ONLY WHILE SOMETHING OF THIS HUB CAN STILL BRING THE CONVERSATION BACK, AND «NOT JUDGED YET»
//    IS NEVER «NOT JUDGED FOR GOOD»)
//   ④ «NOT KNOWN» IS ONE FACT, BOUNDED (F4, F7): the restore, a later batch (34 survivors, the 34th refused) and the listing (EIO) that
//      throw — each «not known», REDs without each catch / with a failed listing read as «none»; the listing HELD past its bound (300 ms
//      placed) — «not known», RED the unbounded listing; the start's finish throwing after the listing began, then the listing landing —
//      the roads stay «not known», RED without the latch.
//   ⑤ THE RE-ADOPTION's CLOSES (F1, F2, F7): kept stopped by its mark, no road, already live, the machine's exit 3 and exit 4,
//      re-adopted, a machine gone from the hosts, a dial link — each road closed; a machine that did not answer keeps its own. RED no
//      close at all; RED F1 this tip's bare continue; F2 a pass asked before the listing waits for the roads, RED this tip's wait —
//      BY CONSTRUCTION (主开发 r14359): the listing is held by the suite's own hand until the early pass is read (the cure's can never
//      end before it; the red copy's is awaited to its end, so its closes fall on a listing not begun), «not formed» said by name.
//      …AND A SILENT MACHINE's ROAD (row B-1137) closes as that conversation's new window enters the live set: told once, the app window its old one held is free then; REDs without that word, with another browser key, a fork
//      taken for its source, a window that came while its machine was asked, a pass that ended early.
//   ⑥ THE KEEPER (F7, F6): its wiring's live keys carry the open roads' keys (RED the release's); the kept browsers' sweep on the same
//      fact, throwing while not known (RED this tip's); the keeper's reconcile keeps a lease nobody carries while the holders are not
//      known (RED without its rule).
//   ⑦ THE AGED FILES (server.js's own isActive), THE AGENT BROWSERS' END, THE WINDOW ATTACH, THE LAYOUT's SHRINK (F7, F6): each keeps
//      what belongs to a conversation whose road is open; each RED without the road.
//   ⑧ 主开发 r11311 (THE SMALL FOLLOW's LEGS, r11273): G2 a record made an orphan while the listing runs (after its folder read, before
//      the roads are known) has its road once they are known (RED the old condition: a road only once the listing is done); G3 (a) a
//      re-adoption pass that ends on a throw (its listener's start refused) still marks its records read — an orphan made after it gets
//      no road (RED the finally taken out); the kept browsers (G6): «not known» said ONCE over two passes, another failure of the read at
//      each; the list's «carried» reads null (not known) where the read throws (RED the empty set). G2 and G3 (a) reach lateOrphanRoad
//      through a copy whose ONE edit hands it to the leg (its call in the re-probe's retire is ③'s row). G3 (b) is in ⑤: a record whose
//      bytes do not parse has its road closed by the pass (RED the bare continue).
// Run: node scripts/test-live-set-roads.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
import { mutantCopies } from './mutant-copy.mjs';
import { NONE_FAKE } from './lib/probe-walk-fakes.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean — the arguments are swapped'); if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : '')); } return c; };
const DIR = scratch('live-set-roads');
const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const WTE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
const within = (p, ms) => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r('late'), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
// a red control's product edit, its anchor judged BY NAME (B-0d3e): any count but one ('all': none) is a red row naming the anchor and the file
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), n = t.split(String(from)).length - 1;
  if (mode === 'all' ? n === 0 : n !== 1) ok(false, `ANCHOR (${file}): ${JSON.stringify(String(from)).slice(0, 100)} — found ${n} times, ${mode === 'all' ? 'at least one' : 'one'} meant: the copy is not the control it says`);
  return mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quietly = async (fn) => { const l0 = console.log, w0 = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = l0; console.warn = w0; } };

// ── a restore's folders: two local survivors, one paired machine's conversation kept as `.json.orphan`; its fuser held by the scene's own hand ──
const ORPHAN = { sock: 'cw-9-1793300009000', id: 'sess-9-1793300009000', key: 'bk-0000abcd' }, GONE = 'sess-77-1793300077000';
function sceneOf(tag) {
  const d = path.join(DIR, tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  fs.writeFileSync(path.join(bin, 'fuser'), `#!/bin/sh\nn=0; while [ ! -e "${path.join(d, 'go')}" ] && [ $n -lt 250 ]; do n=$((n+1)); sleep 0.02; done\necho 4242\nexit 0\n`, { mode: 0o755 });   // THE HELD PASS: each ask answers once the scene lets it (`go`; by itself after five seconds)
  fs.writeFileSync(path.join(bin, 'pgrep'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
  const ids = [1, 2].map((n) => {
    const sock = `cw-${n}-${1793300000000 + n}`, id = 'sess-' + sock.slice(3);
    fs.writeFileSync(path.join(SOCK, sock), '');
    fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793300000000, cwd: d, backend: 'shell', mode: 'terminal', name: `${tag}-${n}` }));
    fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: 4242, childPid: 4243 })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    return id;
  });
  fs.writeFileSync(path.join(META, ORPHAN.sock + '.json.orphan'), JSON.stringify({ webuiSessionId: ORPHAN.id, host: 'h-paired', keeperSid: 'k9', mode: 'chat', backend: 'claude', name: 'on the paired machine', browserKey: ORPHAN.key, orphanedAt: 1793300009500 }));
  const active = new Map();
  const api = BR.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: 'dtach', NODE_CMD: process.execPath, CHAT_WRAPPER: '',
    activeSessions: active, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
    readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
    broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => null, getDialBridge: () => null, getExitProxy: () => null, note: () => { }, refreshWebuiPids: () => { } });
  return { d, bin, api, active, ids, go: () => fs.writeFileSync(path.join(d, 'go'), ''), all: [...ids, ORPHAN.id, GONE] };
}
// ── the per-session pool links of every conversation of a scene (a member, a pool, one link each) ──
function linksOf(d, ids) {
  const am = new AccountManager({ dataDir: path.join(d, 'accounts') });
  const login = (id) => fs.writeFileSync(path.join(am.subDir(id), '.credentials.json'), JSON.stringify({ claudeAiOauth: { accessToken: 'x', refreshToken: 'r', expiresAt: Date.now() + 36e5, subscriptionType: 'max' } }), { mode: 0o600 });
  const A = am.createSubscription({ name: 'Acct A' }).id; login(A);
  const P = am.createPool({ name: 'Pool' }).id;
  for (const id of ids) am.ensureSessionPoolLink(P, id, A);
  return { am, P, left: () => am.sessionPoolLinks(P).map((l) => l.sessKey).filter(Boolean).sort() };
}
// ── the window leases of a scene's conversations: a first life where each holds one window, then the boot under test ──
const mkRec = (id) => ({ id, label: `App ${id}`, exec: 'x', state: 'ready', display: ':77', pids: { app: 4242, x: null, server: null, wm: null }, starts: {}, backend: 'vnc-display', startedAt: 1 });
function windowsOf(dir, sessions, roadOf) {
  WTE.landedIn(dir);
  const records = new Map(['w-1', 'w-2', 'w-3'].map((h) => [h, mkRec(h)]));
  const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (rec) => Object.values(rec.pids).filter(Boolean), x11EnvFor: () => null,
    launch: async () => null, stop: async () => ({ ok: true }), relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
  return WTE.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: sessions, ...(roadOf ? { roadOf } : {}), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
}
function leasesOf(d, holders) {   // holders: [id, …] — each holds its own window ('w-1', 'w-2', …)
  const dir = path.join(d, 'windows'); fs.mkdirSync(dir, { recursive: true });
  const sessions = new Map(holders.map((id, i) => [id, { agentToken: 'vsst_' + i, claudeSessionId: id, backendSessionId: id, backend: 'claude', name: 'agent ' + i, mode: 'chat' }]));
  const e = windowsOf(dir, sessions, null); e.boot();
  holders.forEach((id, i) => { e.grantReach('w-' + (i + 1), { kind: 'session', id, name: 'agent ' + i }); e.attach('w-' + (i + 1), e.factsForToken('vsst_' + i)); });
  e.shutdown();
  return dir;
}
const bootOf = (dir, sessions, roadOf) => { const e = windowsOf(dir, sessions, roadOf); let r = null; try { r = e.boot(); } finally { e.shutdown(); } return { dropped: r ? r.dropped : -1, kept: r ? r.leases : -1 }; };

try {
  console.log('① BEFORE THE RESTORE\'s LAST BATCH: the roads not known (the restore has not run; the probe pass in flight changes nothing read) — nothing removed; RED the same calls with no road');
  const sc = sceneOf('held');
  const p0 = process.env.PATH; process.env.PATH = sc.bin + ':' + p0;
  let probe = null;
  try { probe = quietly(() => sc.api.probeSockets()); } finally { /* PATH restored after the pass below */ }
  // the clocks fire while the pass is held: each remover, as its own timer would call it now
  const heldRoads = { road: sc.api.roadOf(sc.ids[0]), done: sc.api.openRoads().done }, heldAny = BR.mayRunYet('conv-anyone');
  const linksCure = linksOf(path.join(sc.d, 'cure'), sc.all), linksRed = linksOf(path.join(sc.d, 'red'), sc.all);
  const nCure = linksCure.am.sweepSessionPoolLinks(new Set(sc.active.keys()), { open: (k) => !!sc.api.roadOf(k) }), nRed = linksRed.am.sweepSessionPoolLinks(new Set(sc.active.keys()));
  const holders = [sc.ids[0], ORPHAN.id, GONE];
  const wCure = bootOf(leasesOf(path.join(sc.d, 'wc'), holders), sc.active, (id) => sc.api.roadOf(id)), wRed = bootOf(leasesOf(path.join(sc.d, 'wr'), holders), sc.active, null);
  const held = { live: sc.active.size, ...heldRoads };
  sc.go(); await probe; process.env.PATH = p0;
  ok(held.live === 0 && held.road === 'restore' && held.done === false, `while the pass is held the live set is empty and the roads are NOT KNOWN (a survivor's road «${held.road}»)`, held);
  ok(heldAny === true, '…and any conversation may run still, asked by the id its agent gave it (row B-0b2c: a judge of a stopped one asks that first)', { heldAny });
  ok(nCure === 0 && linksCure.left().length === 4, `the pool links' sweep on the roads removes NOTHING while they are not known (${linksCure.left().length} of 4 links kept)`, { nCure, left: linksCure.left() });
  ok(wCure.dropped === 0 && wCure.kept === 3, `the window leases' boot on the roads drops NOTHING while they are not known (${wCure.kept} of 3 kept)`, wCure);
  ok(nRed === 4 && wRed.dropped === 3, `RED (this tip's calls, no road): the sweep unlinks all ${nRed} links and the boot drops all ${wRed.dropped} leases — survivors' included, the pass still held`, { nRed, wRed });

  console.log('② A PAIRED MACHINE\'s CONVERSATION BEFORE ITS RE-ADOPTION: its road open, its link and lease kept; a gone one judged');
  await quietly(async () => { process.env.PATH = sc.bin + ':' + p0; try { sc.api.restoreSessions(); } finally { process.env.PATH = p0; } });
  const known = await within(sc.api.whenRoadsKnown(), 5000);
  const roads = { known: known && known.done, local: sc.ids.map((id) => sc.api.roadOf(id)), orphan: sc.api.roadOf(ORPHAN.id), gone: sc.api.roadOf(GONE), keys: [...sc.api.openRoads().keys], live: [...sc.active.keys()].sort() };
  ok(roads.known === true && roads.local.every((r) => r === null) && roads.orphan === 'machine' && roads.gone === null && roads.keys.includes(ORPHAN.key) && sc.ids.every((id) => sc.active.has(id)),
    `once the restore's last batch ran: the survivors live, their roads closed; the paired machine's conversation's road OPEN («${roads.orphan}» — its machine not asked yet), its browser key open; the gone one's closed`, roads);
  const L2 = linksOf(path.join(sc.d, 'cure2'), sc.all), L2r = linksOf(path.join(sc.d, 'red2'), sc.all);
  const n2 = L2.am.sweepSessionPoolLinks(new Set(sc.active.keys()), { open: (k) => !!sc.api.roadOf(k) }), n2r = L2r.am.sweepSessionPoolLinks(new Set(sc.active.keys()));
  ok(n2 === 1 && L2.left().includes(ORPHAN.id) && !L2.left().includes(GONE) && sc.ids.every((id) => L2.left().includes(id)), `the pool links' sweep on the roads: the gone one's link unlinked (${n2}), the paired machine's conversation's kept with the survivors'`, L2.left());
  const w2 = bootOf(leasesOf(path.join(sc.d, 'wc2'), holders), sc.active, (id) => sc.api.roadOf(id)), w2r = bootOf(leasesOf(path.join(sc.d, 'wr2'), holders), sc.active, null);
  ok(w2.dropped === 1 && w2.kept === 2, `the window leases' boot on the roads: the gone holder's lease dropped (${w2.dropped}), the survivor's and the paired machine's kept (${w2.kept})`, w2);
  ok(n2r === 2 && !L2r.left().includes(ORPHAN.id) && w2r.dropped === 2, `RED (this tip's calls): the paired machine's conversation's link unlinked and its lease dropped too — judged before its machine answered`, { n2r, left: L2r.left(), w2r });


  // ── 主开发 r11153 (the follow): THE LAW IT COMPLETES — A ROAD IS OPEN ONLY WHILE SOMETHING OF THIS HUB CAN STILL BRING THE CONVERSATION
  // BACK, AND «NOT JUDGED YET» IS NEVER «NOT JUDGED FOR GOOD» ──
  const M = mutantCopies('live-set-roads', REPO);
  const BRSRC = fs.readFileSync(path.join(REPO, 'src/server/boot-restore.js'), 'utf8');
  const brCopy = (tag, edits) => { let t = BRSRC; for (const [a, b, mode] of edits) t = editAnchor(t, a, b, 'src/server/boot-restore.js', mode); return M.load('src/server/boot-restore.js', t, tag); };
  const FAST = path.join(DIR, 'fast-bin'); fs.mkdirSync(FAST, { recursive: true });
  fs.writeFileSync(path.join(FAST, 'fuser'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });   // every survivor answered at once: alive
  fs.writeFileSync(path.join(FAST, 'pgrep'), '#!/bin/sh\necho 4242\nexit 0\n', { mode: 0o755 });
  // each paired machine's own answer to the re-adoption's probe, by its name (the hosts' stand-in hands `h=<id>` as ssh's first word)
  fs.writeFileSync(path.join(FAST, 'ssh'), '#!/bin/sh\ncase "$1" in\n  h=exit3) exit 3;;\n  h=exit4) exit 4;;\n  h=live) echo "PID=4242"; exit 0;;\n  h=slow) n=0; while [ ! -e "$VS_SLOW_GATE" ] && [ $n -lt 240 ]; do n=$((n+1)); sleep 0.05; done; echo "PID=4242"; exit 0;;\n  h=mute) n=0; while [ ! -e "$VS_SLOW_GATE" ] && [ $n -lt 240 ]; do n=$((n+1)); sleep 0.05; done; exit 255;;\n  *) exit 255;;\nesac\n', { mode: 0o755 });
  fs.writeFileSync(path.join(FAST, 'dtach-stand-in'), '#!/bin/sh\nexit 0\n', { mode: 0o755 });
  const withPath = async (fn) => { const p0 = process.env.PATH; process.env.PATH = FAST + ':' + p0; try { return await fn(); } finally { process.env.PATH = p0; } };
  const HOSTS = { exit3: { id: 'exit3' }, exit4: { id: 'exit4' }, down: { id: 'down' }, live: { id: 'live' }, dial: { id: 'dial', transport: 'dial' } };
  // (a machine the list does not hold is THROWN by its code, as src/hosts.js get does: an answer of null hid that the re-adoption ended at such a record)
  const hostsStub = { get: (id) => { if (!HOSTS[id]) throw Object.assign(new Error('host not found'), { code: 'host_not_found' }); return HOSTS[id]; }, sshArgs: (h) => ['h=' + h.id], sshEnv: () => ({ ...process.env }), held: () => false };
  const MARK = { state: 'may-run', pid: 4242, why: 'no-birth', at: 1796200000000 };
  const F2_RED_END_MS = 20000;   // ⑤ RED F2's bound for the copy's early pass to END with the listing held (its own few ms, any load): past it, NOT FORMED by name
  /** a restore's folders: `survivors` local ones, the paired machines' records `orphans` ([{ name, n, host, mode, cid, mark }]) */
  function roadsScene(tag, { BRm = BR, survivors = 2, orphans = [], active = null, extra = {} } = {}) {
    const d = path.join(DIR, tag), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
    for (const x of [SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
    const ids = [];
    for (let n = 1; n <= survivors; n++) {
      const sock = `cw-${n}-${1793400000000 + n}`, id = 'sess-' + sock.slice(3); ids.push(id);
      fs.writeFileSync(path.join(SOCK, sock), '');
      fs.writeFileSync(path.join(META, sock + '.json'), JSON.stringify({ webuiSessionId: id, createdAt: 1793400000000, cwd: d, backend: 'shell', mode: 'terminal', name: `${tag}-${n}` }));
      fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ pid: 4242, childPid: 4243 })); fs.writeFileSync(path.join(BUF, id + '.buf'), '$ ');
    }
    const O = {};
    for (const o of orphans) {
      const sock = `cw-${o.n}-${1793400000000 + o.n}`, id = 'sess-' + sock.slice(3);
      fs.writeFileSync(path.join(META, sock + '.json.orphan'), o.raw != null ? o.raw : JSON.stringify({ webuiSessionId: id, host: o.host, keeperSid: 'k' + o.n, mode: o.mode || 'chat', backend: 'claude', claudeSessionId: o.cid || `c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`, backendSessionId: o.cid || `c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`, name: 'paired ' + o.name, browserKey: 'bk-' + o.n, orphanedAt: 1, ...(o.more || {}) }));
      if (o.mark) fs.writeFileSync(path.join(BUF, id + '.json'), JSON.stringify({ childExitCode: null, childExitSignal: null, remote: o.mark }));
      O[o.name] = { id, sock };
    }
    const act = active || new Map();
    const api = BRm.create({ rootDir: d, PORT: 0, BUFFERS_DIR: BUF, META_DIR: META, SOCKETS_DIR: SOCK, DTACH_CMD: path.join(FAST, 'dtach-stand-in'), NODE_CMD: process.execPath, CHAT_WRAPPER: '',
      activeSessions: act, sessionCounterRef: { value: 0 }, attachToDtach: () => { }, setupSessionPty: () => { },
      readSessionMeta: (s) => { try { return JSON.parse(fs.readFileSync(path.join(META, s + '.json'), 'utf8')); } catch { return {}; } }, writeSessionMeta: (s, m) => fs.writeFileSync(path.join(META, s + '.json'), JSON.stringify(m)), deleteSessionMeta: () => { },
      broadcastToSession: () => { }, broadcastActiveSessions: () => { }, sbNoteServerOp: () => { }, getHosts: () => hostsStub, getDialBridge: () => null, getExitProxy: () => null, note: () => { }, refreshWebuiPids: () => { }, agentEnv: () => ({}), readoptGapMs: 0, ...extra });   // (no pause behind a window brought back: nothing here is about it)
    // …and a window of this hub enters the live set as a create puts it there (src/ws-create.js: that line, then the word of it)
    const enter = (id, s) => { act.set(id, s); BRm.windowStands(s); };
    return { d, META, BUF, SOCK, api, active: act, ids, O, enter };
  }
  const restoreOf = (sc, { probe = true } = {}) => withPath(() => quietly(async () => { if (probe) await sc.api.probeSockets(); return sc.api.restoreSessions(); }));
  const nRoads = (sc) => Object.fromEntries(Object.entries(sc.O).map(([k, o]) => [k, sc.api.roadOf(o.id)]));
  /** fs.promises.readdir of `dir` HELD until released (a placement: the read that never answers), or refused with `code` */
  const holdReaddir = (dir, { code = null, first = false } = {}) => {   // (first: that read alone; every one behind it is answered)
    const rd0 = fs.promises.readdir; let release = null, asked = false;
    const gate = new Promise((r) => { release = r; });
    fs.promises.readdir = function (p, ...a) { if (String(p) !== dir || (first && asked)) return rd0.call(this, p, ...a); asked = true; if (code) return Promise.reject(Object.assign(new Error(`planted ${code}`), { code })); return gate.then(() => rd0.call(this, p, ...a)); };
    return { release: () => release(), asked: () => asked, restore: () => { fs.promises.readdir = rd0; } };
  };

  console.log('④ «NOT KNOWN» IS ONE FACT, BOUNDED (r11153 F4, F7): a restore, a later batch or the listing that throws; a listing past its bound; a listing that lands after «not known»');
  {
    // a registration that throws: the live set's own map refuses the survivor registered past `limit` (a planted throw, never a load) —
    // which survivor that is follows the restore's own order (the sockets' folder), so the refusal is placed by the count
    class Refusing extends Map { constructor(limit) { super(); this.limit = limit; } set(k, v) { if (!this.has(k) && this.size >= this.limit) throw new Error(`planted: the registration of ${k} throws (past ${this.limit})`); return super.set(k, v); } }
    const throwScene = async (BRm, tag, survivors, limit) => {
      const sc = roadsScene(tag, { BRm, survivors, active: new Refusing(limit) });
      const heard = []; const onU = (e) => { if (e && /^planted:/.test(e.message)) heard.push(e.message); else throw e; };
      process.on('uncaughtException', onU);
      let syncThrew = false;
      try { await restoreOf(sc).catch((e) => { syncThrew = true; heard.push(e.message); }); return { known: await within(sc.api.whenRoadsKnown(), 400), heard: heard.length, syncThrew, road: sc.api.roadOf(sc.ids[0]) }; }
      finally { process.removeListener('uncaughtException', onU); }
    };
    const a = await throwScene(BR, 'throw-restore', 2, 1), aR = await throwScene(brCopy('no-restore-catch', [["  try { return restoreSessionsBody(); } catch (e) { roadsNotKnown(`the restore threw: ${(e && e.message) || e}`); throw e; }", '  return restoreSessionsBody();']]), 'throw-restore-red', 2, 1);
    ok(a.known !== 'late' && a.known.done === false && /the restore threw/.test(a.known.why) && a.road === 'restore', `the restore throws: the roads «not known» (${a.known && a.known.why}) — every road open («${a.road}»)`, a);
    ok(aR.known === 'late', 'RED (no catch around the restore): the roads never settle (read at 0.4 s; the cure settles in its own turn) — every remover waiting on the roads waits for ever', aR);
    const b = await throwScene(BR, 'throw-batch', 34, 32), bR = await throwScene(brCopy('no-batch-catch', [["  const oneBatch = () => { try { oneBatchNow(); } catch (e) { roadsNotKnown(`a registration batch threw: ${(e && e.message) || e}`); throw e; } };", '  const oneBatch = () => oneBatchNow();']]), 'throw-batch-red', 34, 32);
    ok(b.known !== 'late' && b.known.done === false && /a registration batch threw/.test(b.known.why) && b.heard === 1 && b.syncThrew === false, `a LATER registration batch throws (34 survivors, the 33rd registered refused — in the second batch): «not known» (${b.known && b.known.why})`, b);
    ok(bR.known === 'late', 'RED (no catch around a later batch): the roads never settle (read at 0.4 s)', bR);
    const listingScene = async (BRm, tag, how) => {
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'down', n: 61, host: 'down' }], extra: how.extra || {} });
      await withPath(() => quietly(() => sc.api.probeSockets()));
      const h = holdReaddir(sc.META, { code: how.code || null });
      try {
        await withPath(() => quietly(async () => sc.api.restoreSessions()));
        const known = await within(sc.api.whenRoadsKnown(), how.waitMs || 1500);
        if (how.afterNotKnown) await how.afterNotKnown(sc, h);
        return { known, asked: h.asked(), done: sc.api.openRoads().done, road: sc.api.roadOf(sc.O.down.id), sc, h };
      } finally { h.release(); await new Promise((r) => setTimeout(r, 30)); h.restore(); }
    };
    const c = await listingScene(BR, 'listing-eio', { code: 'EIO' }), cR = await listingScene(brCopy('listing-failure-read-as-none', [["catch (e) { read = !!e && e.code === 'ENOENT'; if (!read) roads.unlisted = `the records' folder could not be listed (${(e && e.code) || 'an error'})`; }", 'catch (e) { }']]), 'listing-eio-red', { code: 'EIO' });
    ok(c.asked && c.known.done === false && /could not be listed \(EIO\)/.test(c.known.why) && c.road === 'restore', `the listing of the paired machines' records fails (EIO): «not known» (${c.known && c.known.why}), never «no record»`, { known: c.known, road: c.road });
    ok(cR.known && cR.known.done === true && cR.road === null, 'RED (a failed listing read as «none»): the roads «known» with the paired machine\'s conversation closed — judged before its machine answered', { known: cR.known, road: cR.road });
    // F4 (ii): the listing HELD (its read never answers) — past its bound the roads are «not known», said once; the keeper's boot never waits for ever
    const d = await listingScene(BR, 'listing-held', { extra: { roadsListingMs: 300 } }), dR = await listingScene(brCopy('listing-unbounded', [['  roads.listing = Promise.race([past, (async () => {', '  roads.listing = Promise.race([(async () => {']]), 'listing-held-red', { extra: { roadsListingMs: 300 }, waitMs: 700 });
    ok(d.asked && d.known !== 'late' && d.known.done === false && /not listed within 300 ms/.test(d.known.why), `the listing's read HELD: past its bound (300 ms placed) the roads are «not known» (${d.known && d.known.why})`, d.known);
    // row B-0b2c: a judge of a stopped conversation goes by the records once they are read, also past that bound; a remover stays off, as it was told. `at` = the machine a start of its own would have to ask
    const DOWN = 'c0ffee00-0000-4000-8000-000000000061', slowScene = async (BRm, tag) => { const w = {}, x = await listingScene(BRm, tag, { extra: { roadsListingMs: 60 }, afterNotKnown: async (sc, h) => { const say = () => [BRm.mayRunYet('conv-anyone'), BRm.mayRunYet(DOWN), (BRm.mayRunAt(DOWN) || {}).host, sc.api.openRoads().done].join(); w.was = say(); h.release(); w.now = say(); for (let i = 0; i < 500 && w.now === w.was; i++) { await new Promise((r) => setTimeout(r, 2)); w.now = say(); } } }); return x.asked ? w : { was: 'NOT FORMED' }; };
    const sl = await slowScene(BR, 'listing-slow'), slR = [await slowScene(brCopy('slow-listing-for-life', [['    roads.listed = read;\n', '']]), 'listing-slow-red'), await slowScene(brCopy('not-known-is-stopped', [['return !roadsRead() || [...roads.convs', 'return [...roads.convs']]), 'listing-slow-red-2')];
    ok(sl.was === 'true,true,,false' && sl.now === 'false,true,down,false', 'until the records are read any conversation may run still; read after that bound, only the ones they name, and each says its machine; the removers stay off', sl);
    ok(slR[0].now === 'true,true,down,false' && slR[1].was === 'false,false,,false', 'RED twice: a slow folder makes every stopped conversation «may still run» for the hub\'s life; what is not known yet is taken for stopped', slR);
    ok(dR.known === 'late', 'RED (this tip\'s listing, no bound): the roads still not settled at 0.7 s, past twice its bound — the keeper\'s boot and the re-adoption wait for ever', dR.known);
    // F4 (i): «not known» is ONE fact — a listing that lands after the start said «not known» turns no remover back on. Placed: the listing held,
    // then the restore's finish throws after it began (its pids pass, asked right after the listing starts, refuses), then the listing is released
    const latchScene = async (BRm, tag) => {
      const sc0 = { started: () => false };
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'down', n: 62, host: 'down' }], extra: { refreshWebuiPids: () => { if (sc0.started()) throw new Error('planted: the pids pass after the listing began'); } } });
      await withPath(() => quietly(() => sc.api.probeSockets()));
      const h = holdReaddir(sc.META); sc0.started = h.asked;
      try {
        await withPath(() => quietly(async () => { try { sc.api.restoreSessions(); } catch { } }));
        const known = await within(sc.api.whenRoadsKnown(), 1500);
        h.release(); for (let i = 0; i < 20 && sc.api.openRoads().done === false; i++) await new Promise((r) => setTimeout(r, 10));
        return { known, done: sc.api.openRoads().done, road: sc.api.roadOf(sc.ids[0]) };
      } finally { h.release(); h.restore(); }
    };
    const e = await latchScene(BR, 'latch'), eR = await latchScene(brCopy('no-latch', [['    if (roads.unlisted || roads.notKnown) { roadsNotKnown(roads.unlisted || roads.notKnown); return; }', '    if (roads.unlisted) { roadsNotKnown(roads.unlisted); return; }']]), 'latch-red');
    ok(e.known !== 'late' && e.known.done === false && /the restore threw: planted/.test(e.known.why) && e.done === false && e.road === 'restore', `the start said «not known» (${e.known && e.known.why}); the listing that lands after it turns nothing back on — the roads stay «not known» («${e.road}»)`, e);
    ok(eR.known && eR.known.done === false && eR.done === true && eR.road === null, 'RED (no latch): the late listing turns the roads «known» — some removers judge again while the pool links\' sweep stays off: a two-faced fact', eR);
  }

  console.log('⑤ THE RE-ADOPTION CLOSES EACH ROAD ON ITS OWN FACT (r11153 F1, F2, F7): the mark, no road, already live, the machine\'s two exits, re-adopted; a machine gone or on a dial link');
  {
    const ORPH = [{ name: 'marked', n: 71, host: 'live', mark: MARK }, { name: 'noroad', n: 72, host: 'live', mode: 'terminal' }, { name: 'dup', n: 73, host: 'live', cid: 'c0ffee00-0000-4000-8000-0000000000aa' },
      { name: 'exit3', n: 74, host: 'exit3' }, { name: 'exit4', n: 75, host: 'exit4' }, { name: 'down', n: 76, host: 'down' }, { name: 'gone', n: 77, host: 'nowhere' }, { name: 'dial', n: 78, host: 'dial' }, { name: 'live', n: 79, host: 'live' },
      { name: 'garbled', n: 80, host: 'live', raw: '{"webuiSessionId": "sess-80-' }];   // r11311 (3): bytes that do not parse (r11273 G3 b)
    // F2 BY CONSTRUCTION (主开发 r14359: a red control is red by construction, never formed by a race against a wait). The re-adoption is
    // asked BEFORE the listing has begun, and the listing stays HELD BY THE SUITE's OWN HAND — the restore that starts it (restoreOf) is
    // not called — until the early pass is READ. The cure's pass waits for the roads' fact, so while the listing is held it cannot end:
    // it is read as still waiting at `hold` (0.4 s), whatever the machine's load. The red copy's pass does not wait: it is awaited to
    // ITS OWN END (bounded by `hold`, F2_RED_END_MS), so every close it makes falls on the empty maps of a listing not begun. Only then is
    // the listing released. (The release's scene released it at 0.4 s for both: at a load of 46.98 the copy's pass ran past 0.4 s, its
    // closes landed after the listing had opened the roads, and RED F2 did not form.) A red scene whose pass did not end inside its
    // bound is NOT FORMED, said by name
    // …and WHAT STOOD IN THE BOX of a run that is brought back under a new id (row B-cf46): the real store of drafts, one box of the run that comes back, one of a run nobody brings back
    const { SyncStore } = require(path.join(REPO, 'src/sync-store.js')), WORDS = 'words not sent';
    const readoptScene = async (BRm, tag, { early = false, orph = ORPH, hold = 400, mend = null } = {}) => {
      const drafts = new SyncStore('drafts', null, { clients: new Set() }), sc = roadsScene(tag, { BRm, orphans: orph, extra: { getSyncStore: (n) => (n === 'drafts' ? drafts : null) } }), boxOf = (id) => (id ? drafts.get('chat:' + id) ?? null : null); for (const n of ['live', 'down']) if (sc.O[n]) drafts.set('chat:' + sc.O[n].id, WORDS);
      sc.active.set('sess-dup-live', { claudeSessionId: 'c0ffee00-0000-4000-8000-0000000000aa', name: 'already live' });
      let pass = null, earlyState = null, atEnd = null;
      if (early) {   // F2: asked before the listing has begun; the listing is held (no restoreOf) until this pass is read
        pass = withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions()));
        earlyState = await within(pass.then(() => 'ended', (e) => `threw (${(e && e.message) || e})`), hold);
        if (earlyState !== 'late') { const o = sc.api.openRoads(); atEnd = { done: o.done, open: o.ids.size }; }   // read at the pass's end, the listing still held: nothing known, nothing open
      }
      await restoreOf(sc);
      await within(sc.api.whenRoadsKnown(), 3000);
      const mays = () => orph.filter((o) => BRm.mayRunYet(o.cid || `c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`)).map((o) => o.name).join(), mayWas = mays();   // row B-0b2c: which of them may run still, asked by the id its agent gave it
      const before = nRoads(sc); let threw = null; if (mend) mend(sc);
      if (!early) await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())).catch((e) => { threw = (e && e.code) || 'an error'; });
      else if (earlyState === 'late') await pass;
      const after = nRoads(sc), back = [...sc.active].find(([, s]) => s && s.keeperSid === 'k79')?.[0], words = { begun: !!back, back: boxOf(back), was: boxOf(sc.O.live?.id), away: boxOf(sc.O.down?.id) };
      for (const [, s] of sc.active) { try { if (s && s.pty && s.pty.kill) s.pty.kill(); } catch { } }
      return { before, after, earlyState, atEnd, threw, words, may: { was: mayWas, now: mays(), else: BRm.mayRunYet('conv-anyone') } };
    };
    const r = await readoptScene(BR, 'readopt');
    const closed = ['marked', 'noroad', 'dup', 'exit3', 'exit4', 'gone', 'dial', 'live', 'garbled'];
    ok(Object.values(r.before).every((x) => x === 'machine'), `before the re-adoption every paired machine's conversation's road is open («machine» × ${Object.keys(r.before).length})`, r.before);
    ok(closed.every((k) => r.after[k] === null) && r.after.down === 'machine', `the re-adoption closes each road on its own fact — kept stopped by its mark, no road brings it back, already live, the machine says its keeper is gone (exit 3, exit 4), re-adopted, a machine no longer among the hosts, a dial link — and keeps open only a machine that did not answer`, r.after);
    // row B-0b2c: a judge of a stopped conversation knows it by the id its agent gave it, not by its window's
    // row B-7c5e: …and a closed road says that no window comes back, not that the run is over: of one on a dial link, or on a machine that is no longer in VibeSpace, nobody has said that
    ok(r.may.was === ORPH.filter((o) => !o.raw).map((o) => o.name).join() && r.may.now === 'down,gone,dial' && r.may.else === false, '…and by the id its agent gave it, each may run still until somebody says that it has ended: the one whose machine did not answer, and the two whose road is closed and whose machine nobody asked; a record that does not parse names nobody, and no other conversation is held', r.may);
    const mayR = { unnamed: (await readoptScene(brCopy('road-names-nobody', [["return conv ? { conv: String(conv),", "return null ? { conv: String(conv),"]]), 'readopt-unnamed-red')).may, kept: (await readoptScene(brCopy('road-closed-name-kept', [[' roads.closed.add(id); if (may && !roads.over.has(id)) await1(id, may); else roads.convs.delete(id);', ' roads.closed.add(id); if (may && !roads.over.has(id)) await1(id, may);']]), 'readopt-kept-red')).may };
    ok(mayR.unnamed.was === '' && mayR.unnamed.now === '' && mayR.kept.now === r.may.was, 'RED (the road names no conversation): the one that may still run there is judged as stopped; RED (a closed road keeps its name): one that is known to be gone «may still run» for the hub\'s life', mayR);
    // …a record that could not be read as they were listed is read again by the pass, and names its conversation from then on
    const TORN = [{ name: 'down', n: 76, host: 'down', raw: '{' }], mend = (sc) => fs.writeFileSync(path.join(sc.META, sc.O.down.sock + '.json.orphan'), JSON.stringify({ webuiSessionId: sc.O.down.id, host: 'down', keeperSid: 'k76', mode: 'chat', backend: 'claude', claudeSessionId: 'c0ffee00-0000-4000-8000-000000000076' }));
    const tn = (await readoptScene(BR, 'readopt-torn', { orph: TORN, mend })).may, tnR = (await readoptScene(brCopy('torn-stays-nameless', [['if (roads.orphans.has(id) && !roads.convs.has(id)) openRoad(roads.orphans, id, meta);', '']]), 'readopt-torn-red', { orph: TORN, mend })).may;
    ok(tn.was === '' && tn.now === 'down' && tnR.now === '', 'a record that could not be read at the listing and can be at the pass: its conversation may run still (RED: it is judged as stopped, its machine not having answered)', { tn, tnR });
    // …A LISTING THAT COMES BEHIND ITS BOUND: the pass has gone on without it. What the pass settled stays settled; the one whose machine did not answer is awaited from then on
    const behind = async (BRm, tag, enters = '') => {   // (enters: a window of the one whose machine did not answer, before that listing lands or after)
      const orph = ORPH.filter((o) => (enters ? o.name === 'down' : !['marked', 'dup'].includes(o.name))), sc = roadsScene(tag, { BRm, orphans: orph, survivors: 0, extra: { roadsListingMs: 50 } }), h = holdReaddir(sc.META, { first: true }), open = () => orph.filter((o) => sc.api.openRoads().ids.has(sc.O[o.name].id)).map((o) => o.name).join();
      try {
        await restoreOf(sc); const known = await within(sc.api.whenRoadsKnown(), 1500); await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions()));
        const was = open(), n = ORPH.find((o) => o.name === 'down').n, cid = `c0ffee00-0000-4000-8000-${String(n).padStart(12, '0')}`, come = (when) => { if (enters === when) sc.enter('sess-in', { claudeSessionId: cid, backendSessionId: cid, backend: 'claude', name: 'brought back', _browserKey: 'bk-' + n }); };
        come('before'); h.release(); for (let i = 0; i < 500 && BRm.mayRunYet('conv-anyone'); i++) await new Promise((r) => setTimeout(r, 2)); come('after');
        return { formed: h.asked() && known !== 'late' && known.done === false && !BRm.mayRunYet('conv-anyone'), was, now: open(), may: orph.filter((o) => BRm.mayRunYet(`c0ffee00-0000-4000-8000-${String(o.n).padStart(12, '0')}`)).map((o) => o.name).join() };
      } finally { h.release(); h.restore(); for (const s of sc.active.values()) { try { s.pty.kill(); } catch { } } }
    };
    const bh = await behind(BR, 'behind'), bhR = await behind(brCopy('listing-opens-again', [['      if (!roads.closed.has(id)) { openRoad(', '      { openRoad(']]), 'behind-red');
    ok(bh.formed && bh.was === '' && bh.now === 'down' && bh.may === 'down,gone,dial', 'the listing lands behind its bound, and behind the re-adoption, which went on without it: it opens the road of the one whose machine did not answer, and none that the pass has closed, and the two that nobody could ask may run still', bh);
    ok(bhR.formed && bhR.now.split(',').includes('exit3') && bhR.now.split(',').includes('gone'), 'RED (it opens every record it read): the road of one whose machine said it is gone stands open, and whoever removes things waits for its window for the hub\'s life', bhR);
    // …and one that a person brought back here, before that listing landed or after it, has its old window's road closed as any other (row B-1137)
    const LATE5 = [[' if (roads.readoptRead) leftOpen(id); }', ' }']], inOf = async (BRm, tag) => { const r = []; for (const when of ['before', 'after']) { const x = await behind(BRm, `${tag}-${when}`, when); r.push(x.formed ? `${when}: ${x.now || 'none'}, ${x.may || 'none'}` : 'NOT FORMED'); } return r.join(' · '); };
    const in5 = await inOf(BR, 'behind-in'), in5R = await inOf(brCopy('behind-unasked', LATE5), 'behind-in-red');
    ok(in5 === 'before: none, none · after: none, none', 'a window of that conversation stands here as the listing lands behind its bound, or comes after it: its old road is closed, and it may run nowhere else', in5);
    ok(in5R === 'before: down, down · after: down, down', 'RED (what that listing opens is told to no window): both stay open for the hub\'s life', in5R);
    // …HAS IT ENDED SINCE? Each start of the hub awaits that old record anew; a kept end of a run that surely was later than the record lets the conversation go. By the records on disk, and the wiring's one question as it stands
    const LAID = 1793400500000, AWAY5 = (n, cid, more = {}) => ({ name: `a${n}`, n: 200 + n, host: 'down', cid, more: { orphanedAt: LAID, ...more } }), seenOf = (() => { const t = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8'), m = /\nconst endSeen = (.+);\n/.exec(t); if (!m) throw new Error('NOT FORMED: the wiring\'s question'); return (BRm) => new Function('keptPlaceIn', 'require', `return ${m[1]};`)((cid) => BRm.keptPlaceOf(`claude:${cid}`), () => BRm); })();
    const ENDS5 = { later: { at: 60e3, from: 1e3 }, sameRun: { at: 60e3, from: -5e3 }, earlier: { at: -60e3, from: -90e3 }, found: { at: 90e3, from: -5e3, stopReason: 'dead-socket-at-boot' }, foundLater: { at: 90e3, from: 1e3, stopReason: 'dead-socket-at-boot' }, failed: { at: 90e3, from: -5e3, stopReason: 'exited-after-error', afterError: { count: 1, dead: true, at: 1 } },
      restarted: { at: 60e3, from: -5e3, stopReason: 'dead-socket-at-boot', endedBy: { kind: 'restart', actorId: 'pool-restart', name: null } }, marked: { at: 60e3, from: 1e3, stopReason: 'may-run' }, undated: { at: 60e3, from: 1e3 }, twice: { at: 60e3, from: 1e3 }, mixed: { at: 60e3, from: 1e3 }, noEnd: null };
    const endsScene = async (BRm, tag) => {
      const names = Object.keys(ENDS5), of = (k) => `c0ffee05-0000-4000-8000-${String(names.indexOf(k)).padStart(12, '0')}`, late = { orphanedAt: LAID + 120e3 }, none = { orphanedAt: undefined };
      const sc = roadsScene(tag, { BRm, survivors: 0, orphans: [...names.map((k, i) => AWAY5(i, of(k), k === 'undated' ? none : {})), AWAY5(50, of('twice'), late), AWAY5(51, of('mixed'), none)] });
      names.forEach((k, i) => { const e = ENDS5[k]; if (!e) return; const { at, from, ...more } = e, sock = `cw-${300 + i}-${LAID + i}`; fs.writeFileSync(path.join(sc.META, sock + '.json.stopped'), JSON.stringify({ webuiSessionId: 'sess-' + sock.slice(3), backend: 'claude', claudeSessionId: of(k), backendSessionId: of(k), host: 'elsewhere', mode: 'chat', status: 'stopped', stopReason: 'ended', createdAt: LAID + from, stoppedAt: LAID + at, ...more })); });
      const seen = seenOf(BRm), was = BRm.awaitedSince(of('later')); await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000); await quietly(() => BRm.keptRecordOf(`claude:${of('later')}`));
      return { was, held: names.filter((k) => BRm.mayRunYet(of(k))).length === names.length, seen: names.filter((k) => seen(of(k))).join(), latest: ['mixed', 'twice', 'undated'].map((k) => { const x = BRm.awaitedSince(of(k), { dated: true }); return x && x - LAID; }).join() };
    };
    const e5 = await endsScene(BR, 'ends'), e5U = await endsScene(brCopy('ends-undated', [['since: Number(m.orphanedAt) || 0, why }', 'since: 0, why }']]), 'ends-red');
    const e5R = await endsScene(brCopy('ends-loose', [['Math.max((f.run && f.run.at) || 0, found ? 0 : f.stoppedAt || 0)', 'Math.max((f.run && f.run.at) || 0, f.stoppedAt || 0)'], ['ranAt: f.stopReason === STOP_MAY_RUN ? 0 : ', 'ranAt: '], ['at.length && (dated || at.every((n) => n > 0)) ? Math.max(...at) : 0', 'at.length ? Math.min(...at.filter((n) => n > 0)) : 0']]), 'ends-red-2');
    ok(e5.held && e5.was === 0 && e5.latest === '0,120000,0' && e5.seen === 'later,sameRun,foundLater,restarted', 'each is awaited by an old record of a machine that never answers; the kept end of a run that ended, or began, after that record was laid by lets it go. Not so an end from before it, one that a start of the hub only found (that run began before), a mark that it may run still, a record with no date, or one of two that is later or has none', e5);
    ok(e5U.held && e5U.seen === '', 'RED (the date does not go with the road, as it was): none of them is let go, at any start', e5U);
    ok(e5R.held && ['found', 'failed', 'marked', 'twice', 'mixed'].every((k) => e5R.seen.split(',').includes(k)) && !e5R.seen.split(',').includes('earlier'), 'RED (the moment a start found it taken for its end; the mark for an end; the earliest of the dates that are there): each of those five is judged as stopped, though that machine may run it', e5R);
    ok(r.words.begun && r.words.back === WORDS && r.words.was === null && r.words.away === WORDS, 'a run that is brought back has a new id, and what stood in its box goes on with it, once; the box of one whose machine did not answer stays', r.words);
    const rR = await readoptScene(brCopy('no-readopt-closes', [['closeRoad(orphanIdOf(f, ', 'void (orphanIdOf(f, ', 'all'], ['closeRoad(itsId);', 'void itsId;', 'all'], ['for (const id of roads.unkept) if (roads.orphans.has(id)) closeRoad(id);', ''], ["require('./queue-putback.js').create({ getSyncStore, activeSessions }).goesOn(id, orphanIdOf(f, meta));", ''], ['function leftOpen(id) { ', 'function leftOpen(id) { return; ']]), 'readopt-red');
    ok(closed.every((k) => rR.after[k] === 'machine'), 'RED (no close at the re-adoption): every road stays open for the hub\'s life — each one\'s link, files, attach config and try held', rR.after);
    ok(rR.words.begun && rR.words.back === null && rR.words.was === WORDS, 'RED (nobody asks for its box, the same copy): the words stand under a run nobody shows', rR.words);
    const FIND = '  for (const f of marked) closeRoad(orphanIdOf(f, null));\n', SKIP = '    if (marked.has(f)) continue;';
    const findR = await readoptScene(brCopy('find-close-in-pass', [[FIND, ''], [SKIP, '    if (marked.has(f)) closeRoad(orphanIdOf(f, null));\n' + SKIP]]), 'readopt-find-red');
    ok(findR.after.marked === 'machine' && findR.after.noroad === null, 'RED the find (the close put back inside the pass): a landed mark consumes its orphan before the pass lists the folder — the marked conversation\'s road stays open for the hub\'s life', findR.after);
    const f1R = await readoptScene(brCopy('f1-continue', [["    if (!h || h.transport === 'dial') { closeRoad(orphanIdOf(f, meta), awaited(meta, h ? 'dial' : 'gone')); continue; }", "    if (!h || h.transport === 'dial') continue;"]]), 'readopt-f1-red');
    ok(f1R.after.gone === 'machine' && f1R.after.dial === 'machine' && f1R.after.exit3 === null, 'RED F1 (this tip\'s bare continue): a machine gone from the hosts and a dial link keep the roads of those conversations open at EVERY start — nothing of the hub can ever close those roads', f1R.after);
    // (the real list throws for a machine that was removed; a copy that asks it bare ends the pass there: that road and every one behind it stay as they are)
    const goneR = await readoptScene(brCopy('gone-throws', [['    const h = machineOf(meta);', '    const h = hosts.get?.(meta.host);']]), 'readopt-gone-red', { orph: ORPH.filter((o) => o.name === 'gone' || o.name === 'live') });
    ok(goneR.threw === 'host_not_found' && goneR.after.gone === 'machine' && r.threw === null, 'RED (the list asked bare): one record of a machine that was removed ends the whole re-adoption, its own road open for the hub\'s life', { red: goneR.after, threw: goneR.threw, cure: r.threw });
    const e2 = await readoptScene(BR, 'readopt-early', { early: true });
    const e2R = await readoptScene(brCopy('f2-listing-only', [['  await whenRoadsKnown();   // r10918 / r11153 F2', '  if (roads.listing) await roads.listing.catch(() => { });   // r10918 / r11153 F2']]), 'readopt-early-red', { early: true, hold: F2_RED_END_MS });
    ok(e2.earlyState === 'late' && e2.after.noroad === null && e2.after.exit3 === null, 'F2: a re-adoption asked before the listing began waits for the roads\' fact (still waiting at 0.4 s with the listing held by the suite: it cannot end before the listing, by construction) — then its closes stand', { early: e2.earlyState, after: e2.after });
    const f2Formed = e2R.earlyState === 'ended' && !!e2R.atEnd && e2R.atEnd.done === false && e2R.atEnd.open === 0;
    if (!f2Formed) ok(false, `RED F2 NOT FORMED — this tip's copy's pass did not end while the listing was held (${e2R.earlyState} within ${F2_RED_END_MS} ms; at its end ${JSON.stringify(e2R.atEnd)}), so its closes could not be shown falling on a listing not begun`, { early: e2R.earlyState, atEnd: e2R.atEnd, after: e2R.after });
    else ok(e2R.after.dup === 'machine' && e2R.after.exit3 === 'machine' && e2R.after.noroad === null, 'RED F2 (this tip\'s wait, only on a listing already begun): its pass ended while the suite held the listing (its closes on empty maps, by construction) and the listing re-opens those roads for the hub\'s life; not a terminal\'s one, which is no road behind that pass (row B-7c5e)', { early: e2R.earlyState, atEnd: e2R.atEnd, after: e2R.after });
    // 主开发 r11311 (3) — r11273 G3 (b): a record whose bytes do not parse has its road closed by the pass (the scene's «garbled»); RED the
    // bare continue (the two records alone: no machine is asked)
    ok(r.before.garbled === 'machine' && r.after.garbled === null, `r11273 G3 (b): a record whose bytes do not parse — listed with its road open («${r.before.garbled}»), closed by the pass (no road brings it back this process)`, { before: r.before.garbled, after: r.after.garbled });
    const g3bR = await readoptScene(brCopy('g3b-bare-continue', [['    try { meta = JSON.parse(rawMeta); } catch { closeRoad(orphanIdOf(f, null)); continue; }', '    try { meta = JSON.parse(rawMeta); } catch { continue; }']]), 'readopt-g3b-red', { orph: ORPH.filter((o) => o.name === 'garbled' || o.name === 'noroad') });
    ok(g3bR.after.garbled === 'machine' && g3bR.after.noroad === null, 'RED G3 (b) (the bare continue): the record that does not parse keeps its road open for the hub\'s life — its link, files and try held — while the record beside it is closed', g3bR.after);
    // row B-89ee: the pass writes such a record anew under its session and takes the old one away. What else writes one (that the picks of its dead run landed) is never beside that step, and never waits for a machine
    const OPS5 = require(path.join(REPO, 'src/server/conversation-ops.js')), FD5 = require(path.join(REPO, 'src/fd-close.js')), { liveForkPending } = require(path.join(REPO, 'src/claude-lock-capture.js')), SRC5 = 'c0ffee00-0000-4000-8000-000000000081';
    const picksIn = (sc, s) => { try { return JSON.stringify(JSON.parse(fs.readFileSync(path.join(sc.META, s.sockName + '.json'), 'utf8')).picks); } catch { return 'none'; } }, SAVED5 = JSON.stringify({ saved: true }), OWED5 = JSON.stringify({ account: 'acct-picked' });
    const until5 = async (is, ms) => { for (const t0 = Date.now(); !is() && Date.now() - t0 < ms;) await new Promise((r) => setTimeout(r, 10)); return is(); };
    const forkOn = (host) => ({ name: 'rec', n: 81, host, cid: SRC5, more: { forkRequested: true, forkSourceId: SRC5, picks: { account: 'acct-picked' } } }), onRun = (sc, k) => [...sc.active.values()].filter((x) => x && x.keeperSid === k), endRuns = (sc) => { for (const x of sc.active.values()) { try { x.pty.kill(); } catch { } } };
    const forkMay = async (BRm, tag) => { const sc = roadsScene(tag, { BRm, orphans: [forkOn('down')] }); await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000); return [sc.api.roadOf(sc.O.rec.id), BRm.mayRunYet(SRC5)]; }, fork5 = { now: await forkMay(BR, 'fork-may'), RED: await forkMay(brCopy('fork-names-its-source', [['const conv = m && !m.endedThere && !restoredForkPending(m) ?', 'const conv = m && !m.endedThere ?']]), 'fork-may-red') };
    ok(JSON.stringify(fork5.now) === '["machine",false]' && JSON.stringify(fork5.RED) === '["machine",true]', 'a fork that waits for its first message holds no judge of its SOURCE back, whose id its record shows (row B-0b2c); RED (the record taken at its word)', fork5);
    // the last step of a mark is held by the suite's own hand as the pass begins: `hold` = how long the pass is watched, 0.4 s; a copy's, until its window is back
    const markScene = async (BRm, tag, hold = 400) => {
      const sc = roadsScene(tag, { BRm, orphans: [forkOn('live')] }), f = sc.O.rec.sock + '.json.orphan', file = path.join(sc.META, f), rename0 = FD5.renameSyncedAsync; let open = null, begun = false; const gate = new Promise((r) => { open = r; });
      await restoreOf(sc); FD5.renameSyncedAsync = async (...a) => { if (a[1] === file) { begun = true; await gate; } return rename0(...a); };
      try {
        OPS5.provide({}).keepPicks({ orphan: f }, { saved: true }); await until5(() => begun, 5000);
        const pass = withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())), beside = await until5(() => onRun(sc, 'k81').length > 0, hold); open();
        const ended = await within(pass.then(() => 'ended'), 20000); await sc.api.orphansSettled(); if (beside) await until5(() => fs.existsSync(file), 5000);
        const s = onRun(sc, 'k81')[0] || null; return { begun, beside, ended, left: fs.existsSync(file), back: !!s, waits: !!s && liveForkPending(s), says: s ? picksIn(sc, s) : null };
      } finally { open(); FD5.renameSyncedAsync = rename0; endRuns(sc); }
    };
    const m5 = await markScene(BR, 'mark-turn'), m5R = await markScene(brCopy('mark-no-turn', [['const orphanSays = (note, facts) => { orphanTurn = orphanTurn.then(async () => {', 'const orphanSays = (note, facts) => { void Promise.resolve().then(async () => {'], ['      _forkRequested: restoredForkPending(meta),   // row B-89ee', '      // row B-89ee']]), 'mark-turn-red', F2_RED_END_MS);
    ok(m5.begun && !m5.beside && m5.ended === 'ended' && m5.left === false && m5.back && m5.says === SAVED5, 'row B-89ee: that a dead run\'s picks landed is being written into its record as the pass that brings such runs back begins: the pass waits for it and reads it, and no record stands again that the pass took away', m5);
    ok(m5.waits === true, 'row B-89ee: a fork brought back before its first message still waits for its own id: what was picked for it, the account too, does not go to the conversation it comes from', m5);
    ok(m5R.beside && m5R.left === true && m5R.says === OWED5 && m5R.waits === false, 'RED: the mark written beside the pass makes that record again, and the new one owes for good; a fork that reads as its source\'s conversation', m5R);
    // the machine takes its time (its answer is held by the suite's own hand): the mark is written meanwhile; and a person who resumes that conversation meanwhile has the one window
    const WC5 = require(path.join(REPO, 'src/ws-create.js')), flight0 = WC5.resumeInFlight, lateWindow = (sc, flag = false) => { const s = { claudeSessionId: SRC5, backendSessionId: SRC5, _browserKey: 'bk-81', name: 'resumed meanwhile' }; if (flag) OPS5.typedRun.begins(s); sc.enter('sess-late', s); return s; };
    // a Resume on its way: `on` = the machine it names; its end is the suite's to give, with a window or (`refused`) with none
    const whoseWindow = (sc, how) => { if (how === 'open' || how === 'typed') return lateWindow(sc, how === 'typed'); let ends = false; how.end = () => { ends = true; }; WC5.resumeInFlight = (b, id, h = '') => b === 'claude' && id === SRC5 && !ends && h === how.on; };
    // `held`: the mark's last step begins while the machine is asked and is still held as it answers; the pass is watched for that long (0.4 s; a copy's, until its window is back)
    const askScene = async (BRm, tag, { ms = 5000, resumed = null, held = 0 } = {}) => {
      const answers = path.join(DIR, tag + '-answers'), rename0 = FD5.renameSyncedAsync; let asked = false, open = null, begun = false, beside = null, late = null; const gate = new Promise((r) => { open = r; });
      const hosts5 = { ...hostsStub, get: (id) => (id === 'slow' ? { id } : hostsStub.get(id)), sshArgs: (h) => { asked = asked || h.id === 'slow'; return hostsStub.sshArgs(h); }, sshEnv: () => ({ ...process.env, VS_SLOW_GATE: answers }) };
      const sc = roadsScene(tag, { BRm, orphans: [resumed ? { name: 'rec', n: 81, host: 'slow', cid: SRC5 } : forkOn('slow')], extra: { getHosts: () => hosts5 } }), f = sc.O.rec.sock + '.json.orphan', file = path.join(sc.META, f), says = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')).picks.saved === true; } catch { return false; } };
      await restoreOf(sc); if (held) FD5.renameSyncedAsync = async (...a) => { if (a[1] === file) { begun = true; await gate; } return rename0(...a); };
      const pass = withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); let mid = null;
      try {
        try { await until5(() => asked, 5000); if (resumed) late = whoseWindow(sc, resumed); else { OPS5.provide({}).keepPicks({ orphan: f }, { saved: true }); mid = await until5(held ? () => begun : says, ms); } } finally { fs.writeFileSync(answers, ''); }
        if (held) { beside = await until5(() => onRun(sc, 'k81').length > 0, held); open(); }
        const ended = await within(pass.then(() => 'ended'), 20000); await sc.api.orphansSettled(); const on = onRun(sc, 'k81');
        const out = { asked, mid, ...(held ? { beside } : {}), ended, windows: on.length, left: fs.existsSync(file), says: on[0] ? picksIn(sc, on[0]) : null, road: sc.api.roadOf(sc.O.rec.id) };
        if (resumed === 'typed') { const told = []; sc.api.onRoadClosed((ids) => told.push(...(ids || []))); for (let i = 0; i < 2; i++) await sc.api.consumeKeptOf(late, { type: 'result', subtype: 'success' }); out.then = sc.api.roadOf(sc.O.rec.id); out.told = told.length; }
        if (resumed && resumed.end) { const told = []; sc.api.onRoadClosed((ids) => told.push(...(ids || []))); if (!resumed.refused) lateWindow(sc); resumed.end(); out.then = sc.api.roadOf(sc.O.rec.id); out.told = told.filter((x) => x === sc.O.rec.id).length; }
        return out;
      } finally { open(); FD5.renameSyncedAsync = rename0; WC5.resumeInFlight = flight0; endRuns(sc); }
    };
    const TURN5 = '    leave = await orphanPass();\n    try { meta = JSON.parse(await fs.promises.readFile(path.join(META_DIR, f), \'utf-8\')); }', ASK5 = '    const said = await sshOut(h, RC.ARGV_SCRIPT, probe)';
    const a5 = await askScene(BR, 'mark-asked'), a5R = await askScene(brCopy('mark-waits-the-machine', [[TURN5, TURN5.slice(TURN5.indexOf('\n') + 1)], [ASK5, '    leave = await orphanPass();\n' + ASK5]]), 'mark-asked-red', { ms: 400 }), a5O = await askScene(brCopy('record-not-read-anew', [[TURN5, TURN5.replace('try { meta = JSON.parse(', 'try { JSON.parse(')]]), 'mark-asked-old');
    ok(a5.asked && a5.mid === true && a5.ended === 'ended' && a5.windows === 1 && !a5.left && a5.says === SAVED5, 'row B-89ee: while the pass waits for a machine\'s answer that word is written at once, and the window that comes back has it', a5);
    ok(a5R.asked && a5R.mid === false && a5R.windows === 1 && a5R.says === OWED5, 'RED (the pass keeps its turn while it asks): the word waits as long as the machine does, and a hub that ends then lays those picks again; here it is lost with the old record', a5R);
    ok(a5O.mid === true && a5O.windows === 1 && a5O.says === OWED5, 'RED (the record not read anew after the answer): the new one owes what has landed', a5O);
    const w5 = await askScene(BR, 'mark-held', { held: 400 }), w5R = await askScene(brCopy('record-no-turn', [[TURN5, TURN5.slice(TURN5.indexOf('\n') + 1)]]), 'mark-held-red', { held: F2_RED_END_MS });
    ok(w5.asked && w5.mid === true && w5.beside === false && w5.ended === 'ended' && w5.windows === 1 && !w5.left && w5.says === SAVED5, 'row B-89ee: that word still on its way into the record as the machine answers: the pass waits for it before it writes that record anew', w5);
    ok(w5R.asked && w5R.mid === true && w5R.beside === true && w5R.left === true && w5R.says === OWED5, 'RED (no turn for that step): the old record stands again behind the pass, and the new one owes for good', w5R);
    const LIVE5 = '    if (lives()) continue;\n', ANSWERED5 = '    if (lives()) continue;   // …or a person has resumed it', l5 = await askScene(BR, 'resumed-meanwhile', { resumed: 'open' }), l5R = await askScene(brCopy('live-asked-once', [[LIVE5, ''], [ANSWERED5, '    // ']]), 'resumed-meanwhile-red', { resumed: 'open' });
    ok(l5.asked && l5.ended === 'ended' && l5.windows === 0 && l5.road === null, 'a conversation that a person resumed while its machine was asked gets no second window', l5);
    ok(l5R.windows === 1, 'RED (asked before the machine alone): two windows on one conversation', l5R);
    const ANY5 = [[" && (onThatRun(meta, s) || !require('./conversation-ops.js').typedRun.unproven(s))", '']], l5T = await askScene(BR, 'typed-meanwhile', { resumed: 'typed' }), l5U = await askScene(brCopy('typed-as-any', ANY5), 'typed-meanwhile-red', { resumed: 'typed' });
    ok(l5T.windows === 0 && l5T.road === 'machine' && l5T.then === null && l5T.told === 1 && l5U.windows === 0 && l5U.road === null, '…nor where a flag typed into the extra arguments began that window (row B-eccc), whose program may find no such conversation: its road stays open until a turn of it ended well, and closes then, once. RED (taken for any other): the pass closes it on a start that may find nothing', { l5T, l5U });
    // (the pass waits for the end of such a Resume, 30 s at most: scripts/test-orphan-run-stands.mjs has that. Here it does not end before the suite lets it, and that wait is cut)
    const CUT5 = ['RESUME_WAIT_MS = 30e3', 'RESUME_WAIT_MS = 0'], BR5 = brCopy('resume-not-waited-for', [CUT5]), WAY5 = '    if (onItsWay()) continue;', g5 = await askScene(BR5, 'resume-on-its-way', { resumed: { on: 'slow' } }), g5N = await askScene(BR5, 'resume-names-none', { resumed: { on: '' } }), g5R = await askScene(brCopy('flight-not-asked', [[WAY5, ''], CUT5]), 'resume-on-its-way-red', { resumed: { on: 'slow' } }), g5M = await askScene(brCopy('flight-of-that-machine', [["[meta.host, ''].some(", '[meta.host].some(']]), 'resume-names-none-red', { resumed: { on: '' } });
    ok([g5, g5N].every((x) => x.asked && x.ended === 'ended' && x.windows === 0 && x.left && x.road === 'machine'), '…nor one whose Resume is still on its way, its window not open yet, whether that Resume names the machine or not (that it is on its way is a stand-in\'s word here); its record stays, and its road while that Resume is on its way', { g5, g5N });
    // …and what the pass asks is the create's own fact: the hold a Resume takes there, by the key it is taken under, given back behind the line that puts its window into the live set
    { const WS5 = fs.readFileSync(path.join(REPO, 'src/ws-create.js'), 'utf8'), at5 = WS5.indexOf('function resumeInFlight('), fn5 = WS5.slice(at5, WS5.indexOf('\n', at5)), ends5 = (map) => new Function('liveInFlight', `${fn5}\nreturn resumeInFlight;`)(map), P5 = Promise.resolve(), on5 = ends5(new Map([['claude|slow|c-1', P5], ['claude||c-2', P5]]));
      ok(at5 > 0 && on5('claude', 'c-1', 'slow') === true && on5('claude', 'c-2') === true && on5('claude', 'c-1') === false && on5('claude', 'c-2', 'slow') === false && ends5(null)('claude', 'c-1', 'slow') === false && WS5.includes('mine = words(); for (const k of mine) resumesInFlight.set(k, way);') && /\n  liveInFlight = resumesInFlight;/.test(WS5) && WS5.split('activeSessions.set(id, session)').length === 2 && WS5.indexOf('activeSessions.set(id, session)') < WS5.indexOf('finally { try { held.release?.(); }') && /const flightKey = \(h\) => `\$\{backend\}\|\$\{h \|\| ''\}\|\$\{data\.resumeId\}`;/.test(WS5), 'whether a Resume is on its way is read from the create\'s own hold, by the key it is taken under, for the machine it names or for none; that hold ends behind its window (the lines read)'); }
    const NOWORD5 = [['function windowStands(s) { for (const id of roads.left) closeIfHeir(id, s); }', 'function windowStands() { }']], g5F = await askScene(BR5, 'resume-refused', { resumed: { on: 'slow', refused: true } }), g5E = await askScene(brCopy('window-unheard', [...NOWORD5, CUT5]), 'resume-end-red', { resumed: { on: 'slow' } });
    ok([g5, g5N].every((x) => x.then === null && x.told === 1) && g5F.windows === 0 && g5F.left && g5F.then === 'machine' && g5F.told === 0, 'its window enters the live set: the old record\'s road is closed and its removers are told, once; that Resume refused, it stays open, as that of a machine that did not answer', { g5, g5N, g5F });
    ok(g5E.then === 'machine' && g5E.told === 0, 'RED (its window not told): the road stays open beside the window for as long as the hub runs', g5E);
    ok(g5R.windows === 1 && g5M.windows === 1, 'RED (the open windows alone asked, or a Resume that names that machine alone): the pass opens one beside the one that Resume will open', { g5R, g5M });
    // ROW B-1137: A MACHINE THAT DOES NOT ANSWER KEEPS ITS CONVERSATIONS' ROADS OPEN, AND ONE OF THEM IS BROUGHT BACK HERE. Its new window stands in the live set now: the old one comes back no more in this process, and what it held (an app window) is judged from then on
    const cid5 = (n) => `c0ffee00-0000-4000-8000-${String(n).padStart(12, '0')}`, winOf = (id, more = {}) => ({ claudeSessionId: id, backendSessionId: id, name: 'brought back', backend: 'claude', ...more });
    const QUIET = [{ name: 'back', n: 101, host: 'down' }, { name: 'key', n: 102, host: 'down' }, { name: 'bare', n: 103, host: 'down', more: { browserKey: undefined } }, { name: 'fork', n: 104, host: 'down', cid: SRC5, more: { forkRequested: true, forkSourceId: SRC5 } },
      { name: 'waits', n: 105, host: 'down' }, { name: 'run', n: 106, host: 'down', cid: '-', more: { claudeSessionId: null, backendSessionId: null } }, { name: 'other', n: 107, host: 'down' }, { name: 'typed', n: 108, host: 'down' }];
    const standScene = async (BRm, tag) => {
      const sc = roadsScene(tag, { BRm, orphans: QUIET }), told = []; await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000); sc.api.onRoadClosed((ids) => told.push(...(ids || [])));
      // the app window that the old window of `back` holds, and the new one of that conversation asking for it
      const asker = { agentToken: 'vsst_n', claudeSessionId: cid5(101), backendSessionId: cid5(101), backend: 'claude', name: 'brought back', mode: 'chat' }, e = windowsOf(leasesOf(path.join(sc.d, 'held'), [sc.O.back.id]), new Map([['sess-new', asker]]), sc.api.roadOf);
      const ask = () => { try { e.attach('w-1', e.factsForToken('vsst_n')); return 'taken'; } catch (er) { return (er && er.code) || 'threw'; } };
      try {
        e.boot(); e.grantReach('w-1', { kind: 'session', id: 'sess-new', name: 'brought back' });
        await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); const before = nRoads(sc), app = [ask()];
        sc.enter('sess-1', winOf(cid5(101), { _browserKey: 'bk-101' })); app.push(ask()); sc.enter('sess-1b', winOf(cid5(101), { _browserKey: 'bk-101' }));
        sc.enter('sess-2', winOf(cid5(102), { _browserKey: 'bk-999' })); sc.enter('sess-3', winOf(cid5(103))); sc.enter('sess-4', winOf(SRC5, { _browserKey: 'bk-104' }));
        sc.enter('sess-5', winOf(cid5(105), { _browserKey: 'bk-105', _forkRequested: true, _forkSourceId: cid5(105) })); const there = { keeperSid: 'k106', host: 'down', claudeSessionId: cid5(106), backendSessionId: cid5(106), _browserKey: 'bk-106', name: 'on that run' }; OPS5.typedRun.begins(there); sc.enter('sess-6', there);   // (on the very run nothing is left to say, a typed flag or not)
        // (row B-eccc: one that a typed flag began, whose program may find no such conversation: until a turn of it ended well)
        const flag = winOf(cid5(108), { _browserKey: 'bk-108' }); OPS5.typedRun.begins(flag); sc.enter('sess-7', flag); const typed = sc.api.roadOf(sc.O.typed.id); await sc.api.consumeKeptOf(flag, { type: 'result', subtype: 'success' });
        const name = Object.fromEntries(Object.entries(sc.O).map(([k, o]) => [o.id, k])); return { before, after: nRoads(sc), told: told.map((id) => name[id] || id).join(), app, typed };
      } finally { e.shutdown(); }
    };
    const STILL = (r, open) => Object.entries(r.after).every(([k, v]) => v === (open.includes(k) ? 'machine' : null)), s5 = await standScene(BR, 'stands'), s5N = await standScene(brCopy('stands-unheard', NOWORD5), 'stands-red');
    ok(Object.values(s5.before).every((v) => v === 'machine') && STILL(s5, ['key', 'fork', 'waits', 'other']) && s5.told === 'back,bare,run,typed', 'row B-1137: a machine did not answer, and one of its conversations is brought back here: the old window\'s road closes as the new one enters the live set, its removers told once; so too where a window is on that very run', s5);
    ok(s5.app.join() === 'window_leased,taken', '…and the app window its old window held is its own from then on', s5.app);
    ok(STILL(s5N, Object.keys(s5N.after)) && s5N.told === '' && s5N.app.join() === 'window_leased,window_leased', 'RED (its window not told): the road stays open as long as the hub runs, and the app window is refused to the very conversation that held it', s5N);
    // (four rules taken out of one copy: each is read off a record that no other of them touches)
    const s5L = await standScene(brCopy('stands-loose', [[' && (!key || s._browserKey === key)', ''], ['claudeSessionId: ownsItsId(m) ? m.claudeSessionId : null }', 'claudeSessionId: m.claudeSessionId }'], ['(ownsItsId(meta) && !liveForkPending(s) && (', '(ownsItsId(meta) && ('], ...ANY5]), 'stands-loose-red');
    ok(s5L.after.key === null && s5L.after.other === 'machine', 'one whose new window has another browser key keeps its road: the next start may bring the old key back. RED (the key not asked): closed, and that key\'s browser is ended', s5L.after);
    ok(s5L.after.fork === null && s5L.after.waits === null, 'a fork that never had a message is not brought back by its source\'s window, nor its source by a window that is such a fork. RED (the ids alone compared): each closes the other\'s road', s5L.after);
    const s5F = await standScene(brCopy('stands-typed-unsaid', [['if (typed) windowStands(session);', ''], ['(onThatRun(meta, s) || !require(', '(!require(']]), 'stands-found-red');
    ok(s5.after.run === null && s5F.after.run === 'machine', '…and one on that very run has taken it at once, whoever typed what: nothing is left to say. RED (the run not asked): its road stays open', { its: s5.after.run, red: s5F.after.run });
    ok(s5.typed === 'machine' && s5.after.typed === null && s5L.typed === null && s5F.after.typed === 'machine', 'a window that a flag typed into the extra arguments began takes that place with its first turn that ends well, for its program may find no such conversation. RED (as any other): the old window gives way to a start that finds nothing; or (that turn not told) its road stays open', { typed: s5.typed, after: s5.after.typed, asAny: s5L.typed, untold: s5F.after.typed });
    // …a window that came WHILE the machine was asked: its record is in the re-adoption's hands until that is done with it; and a pass that ended before it met the record
    const muteScene = async (BRm, tag) => {
      const answers = path.join(DIR, tag + '-answers'); let asked = false; const hostsM = { ...hostsStub, get: (id) => (id === 'mute' ? { id } : hostsStub.get(id)), sshArgs: (h) => { asked = asked || h.id === 'mute'; return hostsStub.sshArgs(h); }, sshEnv: () => ({ ...process.env, VS_SLOW_GATE: answers }) };
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'rec', n: 111, host: 'mute' }], extra: { getHosts: () => hostsM } }), told = []; await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000); sc.api.onRoadClosed((ids) => told.push(...(ids || [])));
      const pass = withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); let mid = null; try { await until5(() => asked, 5000); sc.enter('sess-m', winOf(cid5(111), { _browserKey: 'bk-111' })); mid = sc.api.roadOf(sc.O.rec.id); } finally { fs.writeFileSync(answers, ''); }
      await within(pass, 20000); return { asked, mid, after: sc.api.roadOf(sc.O.rec.id), told: told.length };
    };
    const u5 = await muteScene(BR, 'mute'), u5R = await muteScene(brCopy('mute-not-looked', [['    if (lives()) continue;   // …or a person has resumed it', '    // '], ['roads.left.add(id); for (const s of activeSessions.values()) closeIfHeir(id, s); }', 'roads.left.add(id); }']]), 'mute-red');
    ok(u5.asked && u5.mid === 'machine' && u5.after === null && u5.told === 1, 'row B-1137: brought back while its machine is being asked: the road stays the re-adoption\'s until that machine did not answer, and closes then', u5);
    ok(u5R.asked && u5R.after === 'machine' && u5R.told === 0, 'RED (the windows not looked over at that moment): that road stays open beside the window', u5R);
    const AL5 = require(path.join(REPO, 'src/server/agent-listener.js')), earlyScene = async (BRm, tag) => { const sc = roadsScene(tag, { BRm, orphans: [{ name: 'rec', n: 112, host: 'down' }] }), ready0 = AL5.ready; let threw = false; await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000);
      AL5.ready = () => Promise.reject(new Error('planted: the agent listener did not start')); try { await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); } catch { threw = true; } finally { AL5.ready = ready0; } const before = sc.api.roadOf(sc.O.rec.id); sc.enter('sess-e', winOf(cid5(112), { _browserKey: 'bk-112' })); return { threw, before, after: sc.api.roadOf(sc.O.rec.id) }; };
    const v5 = await earlyScene(BR, 'early-end'), v5R = await earlyScene(brCopy('early-end-forgotten', [[' for (const id of [...roads.orphans.keys()]) leftOpen(id);', '']]), 'early-end-red');
    ok(v5.threw && v5.before === 'machine' && v5.after === null, 'row B-1137: a record that pass never met (it ended early; one behind its cap of eight goes the same way): its road closes too as that conversation is brought back', v5);
    ok(v5R.threw && v5R.after === 'machine', 'RED (such a record not noted): its road stays open', v5R);
    // …AND WHAT THIS HUB TOOK OVER OF SUCH A RUN IS LAID ONCE: found dead at this start (no process holds its socket), its picks go into the list; its window comes back before that list is on disk (the disk
    // answers by the suite's own hand), or while the list is still held unread
    const DEAD5 = path.join(DIR, 'dead-bin'); fs.mkdirSync(DEAD5, { recursive: true }); for (const b of ['fuser', 'pgrep']) fs.writeFileSync(path.join(DEAD5, b), NONE_FAKE, { mode: 0o755 });
    const ID5 = 'c0ffee00-0000-4000-8000-000000000091', turn5 = async () => { for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r)); }, parts5 = OPS5.provide({}), was5 = Object.fromEntries(['activeSessions', 'savePicks', 'picksLanded', 'getSessionKey', 'tasks', 'listChanged', 'keepPicks'].map((k) => [k, parts5[k]]));
    const onceScene = async (BRm, tag, { unread = false, inside = false } = {}) => {   // `inside`: the disk answers as the pass reads that record anew, in its own turn
      const read0 = fs.promises.readFile; let asked = false, met = false, land = null, held = unread; const disk = new Promise((r) => { land = r; }), saves = [], where = {};
      const sc = roadsScene(tag, { BRm, survivors: 0, extra: { getHosts: () => ({ ...hostsStub, sshArgs: (h) => { asked = true; return hostsStub.sshArgs(h); } }), patchSessionMeta: async (sock, patch) => { const p = path.join(where.META, sock + '.json'); fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p, 'utf8')), ...patch })); return true; } } }); where.META = sc.META;
      const sock = 'cw-91-1793400000091', orphan = path.join(sc.META, sock + '.json.orphan'); fs.writeFileSync(path.join(sc.SOCK, sock), '');
      fs.writeFileSync(path.join(sc.META, sock + '.json'), JSON.stringify({ webuiSessionId: 'sess-' + sock.slice(3), createdAt: 1793400000000, cwd: sc.d, host: 'live', keeperSid: 'k91', mode: 'chat', backend: 'claude', claudeSessionId: ID5, backendSessionId: ID5, name: 'paired', effort: 'low', savedAtStart: { id: ID5, permission: '', effort: '', account: '' }, picks: { account: 'acct-picked' } }));
      OPS5.provide({ activeSessions: sc.active, tasks: null, listChanged() { }, picksLanded: () => disk, getSessionKey: (s) => `claude:${s.claudeSessionId}`, savePicks: (rows) => { if (held) return null; saves.push(rows.map((x) => JSON.stringify(x.config)).join()); return rows.length; } });
      const p1 = process.env.PATH; process.env.PATH = DEAD5 + ':' + p1; try { await quietly(async () => { await sc.api.probeSockets(); sc.api.restoreSessions(); }); } finally { process.env.PATH = p1; }
      const dead = await until5(() => fs.existsSync(orphan), 5000); if (inside) fs.promises.readFile = async function (p, ...a) { if (asked && !met && String(p) === orphan) { met = true; land(true); await turn5(); } return read0.call(this, p, ...a); };
      let ended = null; try { ended = await within(withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())).then(() => 'ended', (e) => (e && e.code) || 'threw'), 20000); } finally { fs.promises.readFile = read0; }
      const s = onRun(sc, 'k91')[0] || null;
      const mid = s ? picksIn(sc, s) : null; let hand = null; if (s && unread) { await quietly(async () => { OPS5.handPick(s, { permission: 'plan' }); }); hand = picksIn(sc, s); held = false; }
      await quietly(async () => { OPS5.settlePicks(); land(true); await turn5(); await sc.api.orphansSettled(); await turn5(); OPS5.settlePicks(); await turn5(); });
      const out = { dead, ...(inside ? { met } : {}), ended, back: !!s, saves, mid, hand, says: s ? picksIn(sc, s) : null, noted: s && s._savedAtStart ? s._savedAtStart.account : null, left: fs.existsSync(orphan) };
      endRuns(sc); OPS5.provide({ keepPicks() { } }); return out;
    };
    const GOES5 = '    const took = tookOver.get(f); tookOver.delete(f);\n', WORD5 = '  if (patchSessionMeta) patchSessionMeta(s.sockName, { picks, ', ASKED5 = '  if (!note.orphan) { if (patchSessionMeta) ', BACK5 = '    if (took && !require(\'./conversation-ops.js\').giveBack(activeSessions, took)) {';
    try {
      const o1 = await onceScene(BR, 'once'), o1R = await onceScene(brCopy('laid-twice', [[GOES5, '    const took = null;\n']]), 'once-red'), o1D = await onceScene(brCopy('word-dropped', [[WORD5, WORD5.replace('(patchSessionMeta)', '(false)')]]), 'once-dropped');
      ok(o1.dead && o1.ended === 'ended' && o1.back && !o1.left && o1.saves.length === 1 && o1.noted === 'acct-picked', 'row B-89ee: the window of a run found dead comes back before the list that took its picks is on disk: they are laid once, and that session knows what was saved', o1);
      ok(o1.mid === OWED5 && o1.says === SAVED5, 'row B-89ee: …its new record owes them until the list is on disk, and says then that they landed', o1);
      ok(o1R.dead && o1R.back && o1R.saves.length === 2, 'RED (that session owes them too): laid a second time', o1R);
      ok(o1D.dead && o1D.back && o1D.says === OWED5, 'RED (that word not written): the new record owes them for good, and the next start of the hub lays them again', o1D);
      const i1 = await onceScene(BR, 'once-inside', { inside: true }), i1R = await onceScene(brCopy('word-with-the-old', [[ASKED5, ASKED5.replace('(patchSessionMeta)', '(false)')]]), 'once-inside-red', { inside: true });
      ok(i1.dead && i1.met && i1.back && !i1.left && i1.saves.length === 1 && i1.says === SAVED5, 'row B-89ee: …the list on disk just as the pass writes that record anew: the word waits for that step and goes into the new one', i1);
      ok(i1R.dead && i1R.met && i1R.back && i1R.says === OWED5, 'RED (that word gone with the old record): the new one owes them for good', i1R);
      const o2 = await onceScene(BR, 'once-unread', { unread: true }), o2R = await onceScene(brCopy('note-alone', [[BACK5, '    if (took) {']]), 'once-unread-red', { unread: true }), both = (x) => { const p = JSON.parse(x); return [p.account || null, p.permission || null].join(); };
      ok(o2.dead && o2.back && both(o2.hand) === 'acct-picked,plan', 'row B-89ee: that list still held unread: what the run owed stays in the record of the window that came back, and a mode picked there by hand joins it', o2);
      ok(o2.saves.length === 1 && both(o2.saves[0]) === 'acct-picked,plan' && o2.says === SAVED5, 'row B-89ee: …and both land in one write as the list is read', o2);
      ok(o2R.dead && o2R.back && both(o2R.hand) === ',plan', 'RED (owed by the hub\'s note alone): the mode takes the place of the account in that record, and a hub that ends now has lost who pays', o2R);
    } finally { OPS5.provide(was5); }
    // A BRANCH THAT NEVER HAD A MESSAGE HAS THE ID OF THE CONVERSATION IT COMES FROM: neither is the other. And a run that a window is on already gets no second one, whatever its id
    const twoScene = async (BRm, tag) => {
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'fork', n: 82, host: 'live', cid: SRC5, more: { forkRequested: true, forkSourceId: SRC5 } }, { name: 'on', n: 83, host: 'live' }] });
      sc.active.set('sess-src', { claudeSessionId: SRC5, backendSessionId: SRC5, name: 'the source' }); sc.active.set('sess-on', { claudeSessionId: null, keeperSid: 'k83', host: 'live', name: 'on that run' });
      await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000); await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions()));
      const on = (k) => [...sc.active.values()].filter((x) => x && x.keeperSid === k), out = { fork: on('k82').length, same: on('k83').length }; for (const x of sc.active.values()) { try { x.pty.kill(); } catch { } } return out;
    };
    const t5 = await twoScene(BR, 'two'), t5R = await twoScene(brCopy('ids-alone', [['onThatRun(meta, s) || (ownsItsId(meta) && !liveForkPending(s) && (', '!!(meta.claudeSessionId && (']]), 'two-red');
    ok(t5.fork === 1 && t5.same === 1, 'a branch with no message yet comes back while the conversation it comes from runs here; a run that a window is on gets no second window', t5);
    ok(t5R.fork === 0 && t5R.same === 2, 'RED (the ids alone compared): the branch stays out for that start, and the run gets a second window', t5R);
  }

  console.log('⑥ THE BROWSER KEEPER (r11153 F7, F6): its live keys carry the open roads\' keys; while the holders are not known every lease is carried; the kept browsers\' sweep on the same fact');
  {
    const MPW = fs.readFileSync(path.join(REPO, 'src/server/mounts-plugins-wiring.js'), 'utf8');
    const fnOf = (src, re) => { const m = re.exec(src); return m ? m[1] : null; };
    const keeperKeys = fnOf(MPW, /\n      liveKeys: (\(\) => \{ const out = new Set\(\[\.\.\.activeSessions\.values\(\)\][^\n]*? return out; \}),\n/);
    const keptKeys = fnOf(MPW, /browserKept = require\('\.\/browser-kept'\)\.create\(\{[^\n]*?liveKeys: (\(\) => \{ const r = typeof openRoads[^\n]*? return out; \}) \/\*/);
    const mk = (text) => new Function('activeSessions', 'openRoads', `return (${text});`);
    const live = new Map([['sess-live', { _browserKey: 'bk-live' }]]);
    const known = () => ({ done: true, ids: new Set(['sess-far']), keys: new Set(['bk-far']) }), notYet = () => ({ done: false, ids: new Set(), keys: new Set() });
    const kk = keeperKeys ? [...mk(keeperKeys)(live, known)()] : null;
    ok(!!kk && kk.includes('bk-live') && kk.includes('bk-far'), `the keeper's live keys (its wiring's own line): the live set's AND the open roads' keys — ${JSON.stringify(kk)}`, kk);
    const kkR = [...mk('() => new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean))')(live, known)()];
    ok(!kkR.includes('bk-far'), 'RED (the release\'s live keys): an open road\'s key carried by nobody — its lease dropped at the boot\'s reconcile', kkR);
    let kt = null, ktThrew = null; try { kt = keptKeys ? [...mk(keptKeys)(live, known)()] : null; mk(keptKeys)(live, notYet)(); } catch (e2) { ktThrew = e2.message; }
    ok(!!kt && kt.includes('bk-far') && /not known yet/.test(String(ktThrew)), `the kept browsers' sweep (F6): the open roads' keys carried; the roads not known yet ⇒ its live keys THROW — its own rule: a pass lacking a fact removes nothing («${ktThrew}»)`, { kt, ktThrew });
    let ktR = null, ktRThrew = null; try { ktR = [...mk('() => new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean))')(live, notYet)()]; } catch (e2) { ktRThrew = e2.message; }
    ok(!ktRThrew && !ktR.includes('bk-far'), 'RED (this tip\'s kept sweep): the roads not known, its pass reads an empty live set — a late conversation\'s kept folder in the size bound\'s line', { ktR, ktRThrew });
    // the keeper's own rule while the holders are not known: a lease nobody carries is KEPT (every lease carried); known: dropped
    const Kk = require(path.join(REPO, 'src/server/browser-keeper.js')), Fk = require(path.join(REPO, 'src/browser-facts.js')), Bk = require(path.join(REPO, 'src/browser-profiles.js'));
    const KBIN = path.join(DIR, 'keeper-bin'); fs.mkdirSync(KBIN, { recursive: true });
    fs.writeFileSync(path.join(KBIN, 'agent-browser'), '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "agent-browser 0.38.1"; exit 0; fi\necho \'{"success":true,"data":{}}\'\nexit 0\n', { mode: 0o755 });
    const kenv = { PATH: `${KBIN}:/usr/bin:/bin`, HOME: DIR };
    const leaseKept = async (Km, tag, hk) => {
      const dataDir = path.join(DIR, 'keeper-' + tag); fs.mkdirSync(dataDir, { recursive: true });
      const id = 'bp-77000001', key = 'bk-0000beef';
      const prof = Bk.newProfileRecord({ id, label: '(ephemeral) Chat', dir: null, ephemeral: true, owner: { kind: 'conversation', id: key }, now: 1790000000000 });
      try { require(path.join(REPO, 'src/store-writer.js')).storeWriter().flushSync(); } catch { }
      fs.writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [prof], leases: [{ profileId: id, browserKey: key, sessionId: null, targetId: null, since: 1790000000000, input: 'agent', viewers: 0, carrierLostAt: null, alias: 'ephemeral' }],
        browsers: { [id]: { profileId: id, state: 'stopped', pid: null, starttime: null, cdpUrl: null, ns: 'vs-' + key, startedAt: 1790000000000, endedAt: 1790000001000, stoppedBy: 'idle', lastError: null } }, children: {}, told: {}, pins: {} }));
      const quiet = () => { };
      const execFileImpl = (bin, args, opts, cb) => { const c = typeof opts === 'function' ? opts : cb; setImmediate(() => c(null, '{"success":true,"data":{}}', '')); return { on() { }, kill() { } }; };
      const k = Km.create({ dataDir, homeDir: DIR, env: () => kenv, runtime: Fk.createBrowserRuntime({ env: kenv, execFileImpl }), liveKeys: () => new Set(), holdersKnown: () => hk, install: false, log: { log: quiet, warn: quiet, error: quiet, info: quiet }, broadcast: () => { }, tickMs: 3600e3 });
      try { await quietly(async () => { await k.reconcile({ graceMs: 0 }); }); return (k._reg().leases || []).length; } finally { try { k.shutdown && k.shutdown(); } catch { } }
    };
    const kept = await leaseKept(Kk, 'not-known', false), dropped = await leaseKept(Kk, 'known', true);
    const KSRC = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const KkR = M.load('src/server/browser-keeper.js', editAnchor(KSRC, '    try { if (!holdersKnown()) { for (const l of reg.leases || []) if (l && l.browserKey) out.add(l.browserKey); for (const k of Object.keys(reg.children || {})) out.add(k); } } catch { /* none */ }\n', '', 'src/server/browser-keeper.js'), 'no-holders-rule');
    const keptR = await leaseKept(KkR, 'not-known-red', false);
    ok(kept === 1 && dropped === 0, `the keeper's reconcile: the holders NOT known ⇒ the lease nobody carries is kept (${kept}); known ⇒ dropped (${dropped} left)`, { kept, dropped });
    ok(keptR === 0, 'RED (the keeper without its not-known rule): the lease dropped while the start cannot tell which conversations came back', { keptR });
  }

  console.log('⑦ THE AGED FILES, THE AGENT BROWSERS\' END, THE WINDOW ATTACH, THE LAYOUT\'s SHRINK (r11153 F7, F6): each on the roads');
  {
    const SRVT = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8');
    const am = /sweepAgedWrapperFiles\(BUFFERS_DIR, \{ cutoff, isActive: (\(id\) => [^\n]*?) \}\);/.exec(SRVT);
    const srvRequire = createRequire(path.join(REPO, 'server.js'));
    const agedRun = async (lambdaText, tag) => {
      const BUF = path.join(DIR, 'aged-' + tag); fs.mkdirSync(BUF, { recursive: true });
      const old = Date.now() / 1000 - 8 * 86400;
      for (const id of ['sess-far-1', 'sess-gone-1']) for (const ext of ['.buf', '.json']) { const f = path.join(BUF, id + ext); fs.writeFileSync(f, ext === '.json' ? '{}' : '$ '); fs.utimesSync(f, old, old); }
      const isActive = new Function('activeSessions', 'require', 'roadOf', `return (${lambdaText});`)(new Map(), srvRequire, (id) => (id === 'sess-far-1' ? 'machine' : null));
      await quietly(() => require(path.join(REPO, 'src/server/wrapper-files.js')).sweepAgedWrapperFiles(BUF, { cutoff: Date.now() - 7 * 86400e3, isActive }));
      return fs.readdirSync(BUF).sort();
    };
    const aged = am ? await agedRun(am[1], 'cure') : null, agedR = am ? await agedRun(am[1].replace(' || !!roadOf(id)', ''), 'red') : null;
    ok(!!aged && aged.includes('sess-far-1.buf') && !aged.includes('sess-gone-1.buf'), `the aged files' sweep (server.js's own isActive): a conversation whose road is open keeps its buffer and side file; a gone one's go — left ${JSON.stringify(aged)}`, aged);
    ok(!!agedR && !agedR.includes('sess-far-1.buf'), 'RED (its isActive without the road): the open road\'s files swept with the gone one\'s', agedR);
    // r15331 (3): THE WALK IS OFF THE LOOP, so a conversation may come back while the disk answers — its owner is asked again right before the file goes
    const WREL = 'src/server/wrapper-files.js', WFSRC = fs.readFileSync(path.join(REPO, WREL), 'utf8'), WFN = require(path.join(REPO, WREL)), weekAgo = () => Date.now() - 7 * 86400e3;
    const planted = (dir, names) => { fs.mkdirSync(dir, { recursive: true }); const old = Date.now() / 1000 - 8 * 86400; for (const n of names) { fs.writeFileSync(path.join(dir, n), '{}'); fs.utimesSync(path.join(dir, n), old, old); } return dir; };
    const backRun = async (WF, tag) => {   // sess-back-1 is live again from the moment its file's age is asked
      const BUF = planted(path.join(DIR, 'back-' + tag), ['sess-back-1.buf', 'sess-gone-1.buf']), live = new Set(), real = fs.promises.stat; let asked = 0;
      fs.promises.stat = async function (p, ...x) { if (String(p) === path.join(BUF, 'sess-back-1.buf')) { asked++; live.add('sess-back-1'); } return real.call(fs.promises, p, ...x); };
      try { await quietly(() => WF.sweepAgedWrapperFiles(BUF, { cutoff: weekAgo(), isActive: (id) => live.has(id) })); } finally { fs.promises.stat = real; }
      return { asked, left: fs.readdirSync(BUF).sort().join() };
    };
    const back = await backRun(WFN, 'cure'), backR = await backRun(M.load(WREL, editAnchor(WFSRC, '      if (st.mtimeMs > cutoff || keeps(fn)) continue;\n', '      if (st.mtimeMs > cutoff) continue;\n', WREL), 'asked-once'), 'red');
    ok(back.asked === 1 && back.left === 'sess-back-1.buf', `a conversation that comes back while its aged file is being looked at keeps the file; a gone one's goes — left ${back.left}`, back);
    ok(backR.asked === 1 && backR.left === '', 'RED (the owner asked only before the look): the file of the conversation that came back is removed', backR);
    // the attach configs' folder holds other files too (the paired machines' tokens): server.js's own `keeps`, driven
    const km = /sweepAgedFiles\(AGENTD_DIR, \{ cutoff, keeps: (\(fn\) => \{\n[\s\S]{0,400}?\n      \}) \}\);/.exec(SRVT);
    const cfgRun = async (lambdaText, tag) => {
      const dir = planted(path.join(DIR, 'attach-' + tag), ['dial-tokens.json', 'session-sess-far-1.json', 'session-sess-gone-1.json']);
      const keeps = new Function('activeSessions', 'require', 'roadOf', `return (${lambdaText});`)(new Map(), srvRequire, (id) => (id === 'sess-far-1' ? 'machine' : null));
      const n = await quietly(() => WFN.sweepAgedFiles(dir, { cutoff: weekAgo(), keeps }));
      return { n, left: fs.readdirSync(dir).sort().join() };
    };
    const cfg = km ? await cfgRun(km[1], 'cure') : null, cfgR = km ? await cfgRun(km[1].replace(' || !!roadOf(m[1])', ''), 'red') : null;
    ok(!!cfg && cfg.n === 1 && cfg.left === 'dial-tokens.json,session-sess-far-1.json', `the attach configs' sweep (server.js's own keeps): a gone conversation's config goes; one whose road is open, and every file that is no attach config, stay — left ${cfg && cfg.left}`, cfg);
    ok(!!cfgR && cfgR.left === 'dial-tokens.json', 'RED (its keeps without the road): the open road\'s attach config removed with the gone one\'s', cfgR);
    ok((SRVT.match(/\bsweepAgedFiles\(/g) || []).length === 2 && SRVT.includes("sweepAgedFiles(path.join(__dirname, 'data', 'chat-frames'), { cutoff: Date.now() - 48 * 3600 * 1000 })"), 'server.js sweeps two folders by the shared helper: the attach configs (with a keeps) and the handed-over chat frames, whose files name no owner — by age alone, 48 h');
    // the agent browsers' end: an agent browser opened by a conversation whose road is open is not ended at the boot's reconcile
    const agentRun = (roadOf, tag) => {
      const dir = path.join(DIR, 'agent-' + tag); fs.mkdirSync(dir, { recursive: true }); WTE.landedIn(dir);
      const stops = [];
      const rec = { ...mkRec('ab-1'), origin: 'agent-browser', by: { sessionId: ORPHAN.id } };
      const keeper = { listApps: () => [rec], get: (id) => (id === 'ab-1' ? rec : null), sessionPids: () => [4242], x11EnvFor: () => null, launch: async () => null, stop: async (id) => { stops.push(id); return { ok: true }; }, relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
      const e = WTE.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: new Map(), ...(roadOf ? { roadOf } : {}), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
      try { e.boot(); } finally { e.shutdown(); }
      return new Promise((r) => setImmediate(() => r(stops.length)));
    };
    const ab = await agentRun((id) => (id === ORPHAN.id ? 'machine' : null), 'cure'), abR = await agentRun(null, 'red');
    ok(ab === 0, `the agent browsers' opener-ended sweep: the opener's road open — its agent browser not ended (${ab} stopped)`, ab);
    ok(abR === 1, 'RED (no road): the agent browser of a conversation not back yet ended at the boot', abR);
    // the window attach (F6): another conversation's attach does not take the lease of a holder whose road is open
    let lastAttach = null;
    const attachRun = (WTm, tag, road = 'machine') => {
      const dir = path.join(leasesOf(path.join(DIR, 'attach-' + tag), [ORPHAN.id])); const sessions = new Map([['sess-other', { agentToken: 'vsst_o', claudeSessionId: 'sess-other', backendSessionId: 'sess-other', backend: 'claude', name: 'other', mode: 'chat' }]]);
      (typeof WTm.landedIn === 'function' ? WTm : WTE).landedIn(dir);
      const records = new Map([['w-1', mkRec('w-1')]]);
      const keeper = { listApps: () => [...records.values()], get: (id) => records.get(id) || null, sessionPids: (r) => Object.values(r.pids).filter(Boolean), x11EnvFor: () => null, launch: async () => null, stop: async () => ({ ok: true }), relaunch: async () => null, takeoverViewer: (id, v) => ({ ok: true, viewers: [v] }), registry: () => [] };
      const e = WTm.create({ keeper, dataDir: dir, env: () => ({}), activeSessions: sessions, roadOf: (id) => (id === ORPHAN.id ? road : null), bins: { xdotool: null, gdbus: null }, procExe: () => null, log: { warn() { }, log() { } }, broadcast: () => { } });
      try { e.boot(); e.grantReach('w-1', { kind: 'session', id: 'sess-other', name: 'other' }); try { e.attach('w-1', e.factsForToken('vsst_o')); return 'taken'; } catch (er) { lastAttach = er; return er && er.code; } } finally { e.shutdown(); }
    };
    const WSRC = fs.readFileSync(path.join(REPO, 'src/server/window-targets-engine.js'), 'utf8');
    const at = attachRun(WTE, 'cure'), atR = attachRun(M.load('src/server/window-targets-engine.js', editAnchor(WSRC, 'if (sessionLive(cur.sessionId) || comes(cur.sessionId)) {', 'if (sessionLive(cur.sessionId)) {', 'src/server/window-targets-engine.js'), 'attach-no-road'), 'red');
    ok(at === 'window_leased', `the window attach: a holder whose road is open keeps its lease — another conversation is refused («${at}»)`, at);
    ok(atR === 'taken', 'RED (this tip\'s attach): the lease taken as «orphaned» from a conversation not back yet', atR);
    const atNK = attachRun(WTE, 'not-known', 'restore'), nkWords = String(lastAttach && lastAttach.message);
    ok(atNK === 'window_leased' && /cannot yet tell which conversations came back/.test(nkWords) && /else at the next start/.test(nkWords), `r11273 G4: on a start whose roads are not known the refusal names that cause and what ends it — «…${nkWords.slice(nkWords.indexOf(' — its holder'), nkWords.indexOf(' — its holder') + 90)}…»`, nkWords);
    // the layout's shrink (F6): ws-handler's own alive answer — a conversation whose road is open is alive to the shrink
    const WSH = fs.readFileSync(path.join(REPO, 'src/ws-handler.js'), 'utf8');
    const al = /evidence: data\.evidence, alive: (\(sid\) => [^\n]*?), recent: recentArrivals/.exec(WSH);
    const aliveOf = (text, roadOf) => new Function('activeSessions', 'roadOf', `return (${text});`)(new Map(), roadOf);
    const shrinkAlive = al ? aliveOf(al[1], (id) => (id === ORPHAN.id ? 'machine' : null))(ORPHAN.id) : null;
    ok(shrinkAlive === true, 'the layout\'s shrink (ws-handler\'s own alive): a window of a conversation whose road is open stays in the layout', { shrinkAlive });
    ok(aliveOf('(sid) => activeSessions.has(sid)', null)(ORPHAN.id) === false, 'RED (this tip\'s alive): that window leaves the layout with no evidence');
  }

  console.log('⑧ THE SMALL FOLLOW\'s LEGS (主开发 r11311): G2 a record made an orphan during the listing; G3 (a) a pass that ends on a throw; G6 the kept browsers while the roads are not known');
  {
    // the product's boot-restore with its lateOrphanRoad handed to the leg — the copy's ONE edit (no behaviour moves); each red adds its own
    const HAND = ['    readoptOrphanKeeperSessions, probeSockets,', '    readoptOrphanKeeperSessions, lateOrphanRoad, probeSockets,'];
    const LATE = 'if (roads.readoptRead) { if (may) { roads.convs.set(id, may); roads.orphanSock.set(f, id); } return; }';
    const BRh = brCopy('late-road-handed', [HAND]);
    const LATER = 'c0ffee08-0000-4000-8000-000000000001', orphanOf = (sc, n) => { const sock = `cw-${n}-${1793400000000 + n}`, id = 'sess-' + sock.slice(3), m = { webuiSessionId: id, host: 'down', keeperSid: 'k' + n, mode: 'chat', backend: 'claude', claudeSessionId: LATER, browserKey: 'bk-' + n, orphanedAt: 1 };
      fs.writeFileSync(path.join(sc.META, sock + '.json.orphan'), JSON.stringify(m)); sc.api.lateOrphanRoad(sock + '.json.orphan', m); return id; };
    // G2: the listing's folder read answers with the folder AS IT WAS, then waits — the record made an orphan in between is not in its names.
    // The record is written only once that read has ANSWERED (asked is not enough: the read runs on the thread pool and could still see it)
    const duringListing = async (BRm, tag) => {
      const sc = roadsScene(tag, { BRm });
      await withPath(() => quietly(() => sc.api.probeSockets()));
      const rd0 = fs.promises.readdir; let release = () => { }, answered = false; const gate = new Promise((r) => { release = r; });
      fs.promises.readdir = function (p, ...a) { if (String(p) !== sc.META) return rd0.call(this, p, ...a); const read = rd0.call(this, p, ...a); read.then(() => { answered = true; }, () => { answered = true; }); return gate.then(() => read); };
      try {
        await withPath(() => quietly(async () => sc.api.restoreSessions()));
        for (let i = 0; i < 200 && !answered; i++) await new Promise((r) => setTimeout(r, 2));
        const id = orphanOf(sc, 83);
        release();
        const known = await within(sc.api.whenRoadsKnown(), 1500);
        return { answered, known: known && known.done, road: sc.api.roadOf(id), key: sc.api.openRoads().keys.has('bk-83'), may: `${BRm.mayRunYet(LATER)} ${(BRm.mayRunAt(LATER) || {}).host ?? null}` };
      } finally { release(); fs.promises.readdir = rd0; }
    };
    const g2 = await duringListing(BRh, 'g2'), g2R = await duringListing(brCopy('g2-old-condition', [HAND, [LATE, 'if (!roads.done || roads.readoptRead) return;']]), 'g2-red');
    ok(g2.answered && g2.known === true && g2.road === 'machine' && g2.key, `r11273 G2: a record made an orphan while the listing runs (after its folder read, before the roads are known) has its road once they are known («${g2.road}», its browser key open)`, g2);
    ok(g2R.answered && g2R.known === true && g2R.road === null && !g2R.key, 'RED G2 (the old condition: a road only once the listing is done): that record has no road at all until the re-adoption reads it — every remover judges it meanwhile', g2R);
    ok(g2.may === 'true down' && g2R.may === 'false null', 'row B-0b2c: …and it may run still on that machine, by the id its agent gave it (RED, that condition: it is judged as a stopped one until the re-adoption reads its record)', { g2: g2.may, g2R: g2R.may });
    // …the fourth of the places that say so: a conversation here whose files are still being read (its read held by hand past the probes' cap) is listed by its socket's name, and may run still until it is registered
    const filesHeld = async (BRm, tag, there = null, { says = 'ended', stuck = false, lost = '' } = {}) => {   // `there`: its program runs on that paired machine, which is asked meanwhile, and `says` this · `stuck`: its files were read, and its socket cannot be looked at (a flaky mount): asked for behind that · `lost`: its socket went while they were read, 'by itself' or as a person 'stopped' it
      const sc = roadsScene(tag, { BRm, survivors: 1 }), id = sc.ids[0], rec = path.join(sc.META, `cw-${id.slice(5)}.json`), cid = 'c0ffee08-0000-4000-8000-000000000002'; fs.writeFileSync(rec, JSON.stringify({ ...JSON.parse(fs.readFileSync(rec, 'utf8')), claudeSessionId: cid, ...(there ? { host: there, keeperSid: 'k-far', mode: 'chat', backend: 'claude' } : {}) }));
      const rf0 = fs.promises.readFile, st0 = fs.promises.stat, log0 = console.log, caps = { VIBESPACE_PROBE_CAP_MS: '100', VIBESPACE_PROBE_MORE_MS: '50' }, was0 = Object.keys(caps).map((k) => [k, process.env[k]]), say = () => `${sc.api.roadOf(id)} ${BRm.mayRunYet(cid)} ${(BRm.mayRunAt(cid) || {}).host ?? null} ${BRm.mayRunYet('conv-anyone')}`; let release = null, asked = false, stays = false; const gate = new Promise((r) => { release = r; });
      fs.promises.readFile = async function (f, ...a) { if (String(f).startsWith(sc.BUF + path.sep)) { asked = true; await gate; } return rf0.call(this, f, ...a); }; Object.assign(process.env, caps);
      try {
        await restoreOf(sc); const known = await within(sc.api.whenRoadsKnown(), 3000), listed = !sc.active.has(id), was = say(), told = [], where = () => `${sc.api.roadOf(id)} ${JSON.stringify(BRm.mayRunAt(cid))}`;
        if (stuck) { fs.promises.stat = async function (p, ...a) { if (String(p).startsWith(sc.SOCK + path.sep)) throw Object.assign(new Error('planted EIO'), { code: 'EIO' }); return st0.call(this, p, ...a); }; console.log = (...a) => { if (/STAYS LISTED/.test(a.join(' '))) stays = true; }; release(); for (let i = 0; i < 2500 && !stays; i++) await new Promise((r) => setTimeout(r, 2)); console.log = log0; await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); }
        if (lost) { if (lost === 'stopped') for (const s of sc.active.values()) if (s._metaUnread) s._exitAsked = true; fs.promises.stat = async function (p, ...a) { if (String(p).startsWith(sc.SOCK + path.sep)) throw Object.assign(new Error('planted ENOENT'), { code: 'ENOENT' }); return st0.call(this, p, ...a); }; release(); for (let i = 0; i < 2500 && sc.api.roadOf(id) !== null; i++) await new Promise((r) => setTimeout(r, 2)); return { formed: asked && listed && known !== 'late' && known.done === true && !sc.active.has(id), was, now: where(), since: BRm.awaitedSince(cid) > 0 }; }
        if (there) { const asks = []; hostsStub.runStands = async (h) => { asks.push(h); return says; }; try { told.push(where()); for (const press of [false, true]) { await BRm.askAwaited(cid, { press }); told.push(`${asks.length} ${where()}`); } } finally { delete hostsStub.runStands; } } if (stuck) return { formed: asked && listed && known !== 'late' && known.done === true && stays && !sc.active.has(id), was, told }; release(); for (let i = 0; i < 2500 && !(sc.active.has(id) && sc.api.roadOf(id) === null); i++) await new Promise((r) => setTimeout(r, 2));
        return { formed: asked && listed && known !== 'late' && known.done === true && sc.active.has(id), was, now: say(), told };
      } finally { release(); fs.promises.readFile = rf0; fs.promises.stat = st0; console.log = log0; for (const [k, v] of was0) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } for (const s of sc.active.values()) { try { s.pty.kill(); } catch { } } }
    };
    const fh = await filesHeld(BR, 'files-held'), fhR = await filesHeld(brCopy('files-name-nobody', [['openRoad(roads.late, meta.webuiSessionId || sockFile, meta);', 'openRoad(roads.late, meta.webuiSessionId || sockFile, { browserKey: meta.browserKey });']]), 'files-held-red');
    ok(fh.formed && fh.was === 'files true null false' && fh.now === 'null false null false', 'row B-0b2c: a conversation here whose files are still being read may run still, by the id its agent gave it, at no other machine; registered, it is judged as what it is', fh);
    ok(fhR.formed && fhR.was === 'files false null false', 'RED (that road names no conversation): it is judged as a stopped one while its files are read', fhR);
    // …its program runs on a paired machine, and its window stands here: whoever would start it by itself is told that this is still being read, and that machine is not asked for them; a person who presses has it asked, and the window's own road stays its own
    const fhA = await filesHeld(BR, 'files-held-far', 'down'), fhA1 = await filesHeld(brCopy('files-far-silent', [[": here ? 'unread' : ", ' : ']]), 'files-held-far-1', 'down'), fhA2 = await filesHeld(brCopy('files-far-closed', [['if (roads.late.has(id)) roads.convs.delete(id); else { closeRoad(id); endedThere(id, now); }', '{ closeRoad(id); endedThere(id, now); }']]), 'files-held-far-2', 'down');
    ok(fhA.formed && fhA.told.join(' | ') === 'files {"host":"down","why":"unread"} | 0 files {"host":"down","why":"unread"} | 1 files null', 'row B-7c5e: a window of this hub whose files are still being read, its program on a paired machine: «still being read», not «that machine does not answer»; that machine is asked for a person alone, and what it says closes no road of the window', fhA);
    ok(fhA1.formed && /"why":null/.test(fhA1.told[0]) && fhA2.formed && / null null$/.test(fhA2.told[2]), 'RED twice: named by its machine alone, an automation is told to ask a person about it; and its road closed by that answer, the removers judge the window before it is registered', { fhA1, fhA2 });
    // …that machine is no longer in VibeSpace: a person is told so, though the window's files are still read; and a window whose socket cannot be looked at stays listed for this hub's life, so its machine is asked for whoever wants it, as any other
    const fhG = await filesHeld(BR, 'files-held-gone', 'down', { says: 'gone' }), fhGR = await filesHeld(brCopy('files-far-gone', [["r.why === 'gone' ? 'gone' : here ? 'unread' : ", "here ? 'unread' : "]]), 'files-held-gone-red', 'down', { says: 'gone' }), fhS = await filesHeld(BR, 'files-stuck', 'down', { stuck: true }), fhSR = await filesHeld(brCopy('files-stuck-unread', [['roads.stays.add((listed._metaUnread && listed._metaUnread.id) || sockFile); ', '']]), 'files-stuck-red', 'down', { stuck: true });
    ok(fhG.formed && fhG.told[2] === '1 files {"host":"down","why":"gone"}' && fhGR.formed && fhGR.told[2] === '1 files {"host":"down","why":"unread"}', '…that machine was taken off the list: the person who pressed is told so (RED, «still being read»: they wait for an answer that nobody can give)', { fhG, fhGR });
    ok(fhS.formed && fhS.told[1] === '1 files null' && fhSR.formed && fhSR.told[1] === '0 files {"host":"down","why":"unread"}', 'its files were read, and its socket cannot be looked at: that window stays listed, and its machine is asked for an automation too, and says that the run has ended (RED, taken for one that is still being read: no automation starts it for this hub\'s life, and nobody asks)', { fhS, fhSR });
    // …its socket went while its files were read: no window of it comes back in this life of the hub, and that machine has said nothing of its run. One that a person stopped is over
    const fhL = [await filesHeld(BR, 'files-lost', 'down', { lost: 'by itself' }), await filesHeld(BR, 'files-lost-stopped', 'down', { lost: 'stopped' })], fhLR = [await filesHeld(brCopy('files-lost-is-ended', [["? awaited({ ...meta, orphanedAt: Date.now() }, 'late') : null); }", '? null : null); }']]), 'files-lost-red', 'down', { lost: 'by itself' }), await filesHeld(brCopy('files-stopped-awaited', [['pre && pre.sockOk === false && !listed._exitAsked && meta.host', 'pre && pre.sockOk === false && meta.host']]), 'files-lost-stopped-red', 'down', { lost: 'stopped' })];
    ok([...fhL, ...fhLR].every((x) => x.formed) && fhL.map((x) => `${x.now} ${x.since}`).join(' | ') === 'null {"host":"down","why":"late"} true | null null false' && fhLR[0].now === 'null null' && /"why":"late"/.test(fhLR[1].now), 'row B-7c5e: …its socket here went meanwhile: its road closes for whoever removes things, and its run may go on on that machine, awaited since that moment; one that a person stopped is awaited nowhere (RED twice: a second program may start beside that run; and one that was stopped is held)', { fhL, fhLR });
    // G3 (a): the re-adoption's pass ENDS on a throw before it reads its records (its listener's start refused, placed); then a record made an orphan
    const AL = require(path.join(REPO, 'src/server/agent-listener.js'));
    const endedEarly = async (BRm, tag) => {
      const sc = roadsScene(tag, { BRm, orphans: [{ name: 'down', n: 84, host: 'down' }] });
      await restoreOf(sc); await within(sc.api.whenRoadsKnown(), 3000);
      const ready0 = AL.ready; let threw = null;
      AL.ready = () => Promise.reject(new Error('planted: the agent listener did not start'));
      try { await withPath(() => quietly(() => sc.api.readoptOrphanKeeperSessions())); } catch (e) { threw = e && e.message; } finally { AL.ready = ready0; }
      const id = orphanOf(sc, 85);
      return { threw, road: sc.api.roadOf(id), listed: sc.api.roadOf(sc.O.down.id), may: JSON.stringify(BRm.mayRunAt(LATER)) };
    };
    const g3a = await endedEarly(BRh, 'g3a'), g3aR = await endedEarly(brCopy('g3a-no-finally', [HAND, ['  try {   // r11273 G3 (a)', '  {   // r11273 G3 (a)'], ['  } finally {   // r11273 G3 (a)', '  } if (false) {   // r11273 G3 (a)']]), 'g3a-red');
    ok(/planted/.test(String(g3a.threw)) && g3a.road === null && g3a.listed === 'machine', `r11273 G3 (a): a re-adoption pass that ends on a throw («${g3a.threw}») still marks its records read — a record made an orphan after it gets no road (the listed one stays open: its machine not asked)`, g3a);
    ok(/planted/.test(String(g3aR.threw)) && g3aR.road === 'machine', 'RED G3 (a) (the finally taken out): the pass that ended early never says it read its records — every later orphan gets a road nothing of this process closes', g3aR);
    const g3m = await endedEarly(brCopy('late-one-is-stopped', [HAND, [LATE, 'if (roads.readoptRead) return;']]), 'g3m-red');
    ok(g3a.may === '{"host":"down","why":"late"}' && g3m.may === 'null' && g3m.road === null, 'row B-7c5e: …and its run may stand on that machine all the same, though no window of it comes back (RED, no road is taken for no run: it is judged as stopped)', { g3a: g3a.may, g3m: g3m.may });
    // G6: the kept browsers while the roads are not known (the wiring's throw, code «roads-not-known»), then another failure of the read
    const KSP = path.join(REPO, 'src/server/browser-kept.js'), KSRC = fs.readFileSync(KSP, 'utf8');
    const keptRun = async (KSm, tag) => {
      const dataDir = path.join(DIR, 'kept-' + tag); fs.mkdirSync(dataDir, { recursive: true });
      const notKnownYet = () => Object.assign(new Error('the roads into the live set are not known yet this start'), { code: 'roads-not-known' });
      let fault = notKnownYet(); const lines = [];
      const st = KSm.create({ dataDir, keeper: () => ({ ephemeralFor: () => ({ live: false, state: 'stopped' }), profileDirRegistered: () => false, registeredDirs: () => [] }), liveKeys: () => { throw fault; },
        bindings: { keys: () => new Set(), conversationOf: () => null }, listFolders: async () => ({ ok: true, dirs: [], regs: [] }), sweepEveryMs: 0,
        log: { log() { }, info() { }, error() { }, warn: (...a) => lines.push(a.join(' ')) }, execFileImpl: (c, a, o, cb) => { setImmediate(() => cb(null, '', '')); return { on() { }, kill() { } }; } });
      try {
        st.noteStop('bk-0000c0de', { why: 'turn-idle', hasDir: false, tabs: [{ url: 'https://example.org/', title: 'kept' }] });   // a tabs-only row (no folder and no tab: no row)
        const said = () => lines.filter((l) => /the live sessions could not be listed/.test(l)).length;
        await st.sweep(); await st.sweep(); const notKnown = said();
        fault = new Error('planted: the live set could not be read'); await st.sweep(); await st.sweep(); const other = said() - notKnown;
        fault = notKnownYet(); const row = (st.list() || []).find((x) => x.browserKey === 'bk-0000c0de');
        return { notKnown, other, carried: row ? row.carried : 'no row' };
      } finally { try { st.shutdown(); } catch { } }
    };
    const kept = await keptRun(require(KSP), 'cure');
    const keptR = await keptRun(M.load('src/server/browser-kept.js', editAnchor(editAnchor(KSRC, "{ if (e && e.code === 'roads-not-known') { if (roadsUnknownSaid) return; roadsUnknownSaid = true; } log.warn?.(", '{ log.warn?.(', 'src/server/browser-kept.js'), 'catch { carried = null; }   // r11273 G6 (b)', 'catch { }   // r11273 G6 (b)', 'src/server/browser-kept.js'), 'g6-release'), 'red');
    ok(kept.notKnown === 1 && kept.other >= 2, `r11273 G6 (a): «the roads … not known yet» said ONCE over two passes (${kept.notKnown}); another failure of the read said at each pass (${kept.other} over two)`, kept);
    ok(kept.carried === null, `r11273 G6 (b): the panel's row reads «carried» NOT KNOWN (${kept.carried}) while the read throws — never «not carried»`, kept);
    ok(keptR.notKnown >= 2 && keptR.carried === false, 'RED (the release\'s read: said at each pass, the throw taken as the empty set): «not known» said again and again, and the row reads «not carried» — a kept folder of a conversation that may still come back read as nobody\'s', keptR);
  }

  console.log('③ THE CENSUS: every timer of server.js and every remover of the listen — on the roads, or named with why it cannot be reached');
  const SRV = fs.readFileSync(path.join(REPO, 'server.js'), 'utf8').split('\n');
  // each row: a pin (a text its line holds, once), what it is, and its answer: 'roads' (it waits on the roads' fact or judges by them) |
  // 'no-remove' (it reads the live set and removes nothing a conversation uses) | 'not-the-live-set' (it reads no live set) | a reason it
  // cannot be reached by a held pass or a late road
  const ROWS = [
    { pin: 'setTimeout(refreshAvailableModels, 3000);', what: 'the model catalogue', answer: 'not-the-live-set' },
    { pin: 'setInterval(refreshAvailableModels, 3600000);', what: 'the model catalogue, hourly', answer: 'not-the-live-set' },
    { pin: 'setTimeout(checkCredentialExpiry, 20000);', what: 'the sign-ins\' expiry notice', answer: 'not-the-live-set' },
    { pin: 'setInterval(checkCredentialExpiry, 6 * 3600e3);', what: 'the sign-ins\' expiry notice, six-hourly', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => rootFactsNow().then(checkAgentHookHealth)', what: 'the agent hooks\' health probe (a notice)', answer: 'no-remove' },
    { pin: 'setInterval(() => rootFactsNow().then(checkAgentHookHealth)', what: 'the agent hooks\' health probe, six-hourly', answer: 'no-remove' },
    { pin: 'setInterval(() => { // 1s cadence lag probe', what: 'the loop\'s lag probe', answer: 'not-the-live-set' },
    { pin: '  setInterval(() => {\n    try {\n      const mu = process.memoryUsage();', what: 'the memory metric', answer: 'not-the-live-set' },
    { pin: 'setInterval(() => { fsCanary.tick()', what: 'the file system canary', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { try { usageHistory.scan();', what: 'the usage ledger\'s first walk', answer: 'not-the-live-set' },
    { pin: 'setInterval(() => { try {\n', what: 'the usage ledger\'s walks', answer: 'not-the-live-set' },
    { pin: '      setTimeout(async () => {', what: 'a machine\'s grade retry (asked by a device event)', answer: 'not-the-live-set' },
    { pin: 'discDirtyTimers.set(hostId, setTimeout(async () => {', what: 'a machine\'s discovery refresh (asked by its event)', answer: 'not-the-live-set' },
    { pin: 'dirtyTimers.set(hostId, setTimeout(() => {', what: 'a machine\'s device refresh (asked by its event)', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { machineMounts.restore()', what: 'the mounts\' heal', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { portForwards.restore()', what: 'the port forwards\' restore', answer: 'not-the-live-set' },
    { pin: 'const n = exitProxy.reconcileAsks();', what: 'the exit\'s «ask me» items from before the restart', answer: 'its asks are the process\'s own memory — empty after any restart, whatever the live set: nothing of a survivor is in it' },
    { pin: 'markTryRecoverOnRoads({ roadOf, onRoadClosed })', what: 'THE TRY RECOVERY (90 s): a held try judged at its road\'s close, else at its bound (r11153 F5)', answer: 'roads' },
    { pin: 'const { turnDigest } = require(\'./src/server/turn-facts.js\'); let lastTurns', what: 'the turns\' digest broadcast', answer: 'no-remove' },
    { pin: 'setInterval(() => { require(\'./src/reading-repair.js\').prefetchAnchorRows', what: 'the hourly identity repair (the accounts\' readings)', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { try { bridgeWatch.bootSweep(); bridgeWatch.start();', what: 'the dead bridge\'s boot sweep', answer: 'armed after the restore\'s registration: it ends a dead server\'s attach clients found by their parent process, never by the live set, and waits for a live survivor\'s first byte first' },
    { pin: 'setTimeout(() => { const go = () => Promise.resolve().then(() => readoptOrphanKeeperSessions())', what: 'the re-adoption of paired machines\' conversations', answer: 'no-remove' },
    { pin: 'let swept = await require(\'./src/server/wrapper-files.js\').sweepAgedWrapperFiles(BUFFERS_DIR, { cutoff, isActive:', what: 'THE AGED FILES\' SWEEP (30 s): buffers, side files, attach configs', answer: 'roads', timer: 'setTimeout(() => {\n    const cutoff = Date.now() - 7 * 86400000;' },
  ];
  const LISTEN = [
    { pin: 'restoreSessions(); hub.turn(() => { bootBrowserKeeper(); bootWindowLeases();', what: 'THE BROWSER KEEPER\'s and THE WINDOW LEASES\' boot drops', answer: 'roads' },
    { pin: 'whenRoadsKnown().then((f) => { if (!f.done) return; try { const n = accounts.sweepSessionPoolLinks(new Set(activeSessions.keys()), { open: (k) => !!roadOf(k) });', what: 'THE PER-SESSION POOL LINKS\' sweep', answer: 'roads' },
    { pin: 'require(\'./src/server/local-index.js\').configure({', what: 'the person\'s CLI index (data/bin/vibespace)', answer: 'a derived view written from the live set: a survivor not live yet is a row that comes back as it joins; nothing of the conversation is removed' },
  ];
  const MODULE = [   // the removers inside modules, armed by their own create or boot (each read in its file)
    { file: 'src/ws-create.js', pin: 'await browserEnvOf()?.sweep(() => new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean)));', what: 'the browser links\' sweep (20 s at the handler\'s registration)', answer: 'its own records\' half: every conversation record\'s browser key joins the live set, from the records\' one index (src/server/session-records.js: its fill after the start is waited for first); while they are not all read, or one does not read, it removes nothing (src/server/browser-env.js sweep) — a survivor\'s record stands all through the pass; a paired machine\'s conversation has no hub-side browser object (主开发 r10918 (1): not moved)' },
    { file: 'src/server/mounts-plugins-wiring.js', pin: 'for (const k of openRoads().keys) out.add(k);', what: 'the browser keeper\'s live keys (its lease reconcile at boot and at its tick, its children, its daemon census)', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: 'if (!holdersKnown()) {', what: 'the browser keeper while the roads are not known', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (comes(l.sessionId)) continue;', what: 'the window leases\' reconcile (boot, tick)', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (!own && !endedId && comes(opener)) continue;', what: 'the agent browsers\' opener-ended sweep', answer: 'roads' },
    { file: 'src/server/usage-pool-engine.js', pin: 'if (roadOf && t.sid && !s) {', what: 'the try recovery\'s judgement (r11273 G1: a live conversation\'s try is never held — its own turn judges it)', answer: 'roads' },
    { file: 'src/server/auto-resume.js', pin: 'restoreSettled()', what: 'the auto-resume tick\'s «gone»', answer: 'its own «restore settled» (the restore and the re-adoption settled) — a conversation not live before it is not «gone»' },
    // 主开发 r11153 (the follow)
    { file: 'src/server/usage-pool-engine.js', pin: 'const b = timer(() => { if (!held.length) return; try { markTryHeldEnd({ roadOf, only: held });', what: 'the held tries\' bound (F5 ii): judged in true words, never «trying» for good', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: "if (!h || h.transport === 'dial') { closeRoad(orphanIdOf(f, meta), awaited(meta, h ? 'dial' : 'gone')); continue; }", what: 'a paired machine gone from the hosts, or on a dial link (F1): no road of this hub brings it back', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: 'await whenRoadsKnown();   // r10918 / r11153 F2', what: 'the re-adoption waits for the roads\' fact (F2)', answer: 'roads' },
    { file: 'src/server/boot-restore.js', pin: "lateOrphanRoad(sockFile + '.json.orphan', { ...dm, orphanedAt: Date.now() });", what: 'a record made an orphan after the listing (F3): its road, with the date that record now has, while the re-adoption has not read its records; after that none — nothing of this hub brings it back before the next start, which lists it and asks its machine', answer: 'roads' },
    { file: 'src/server/mounts-plugins-wiring.js', pin: "if (r && !r.done) throw Object.assign(new Error('the roads into the live set are not known yet this start'), { code: 'roads-not-known' });", what: 'the kept browsers\' sweep (its boot, its interval, the size bound): its live keys (F6)', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: "(!holdersKnown() || B.keyCarried(conversation, live) ? 'running' : 'gone')", what: 'the keeper\'s daemon census while the holders are not known (F6): its conversation counts as running', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: 'if (v && !holdersKnown()) v.error =', what: 'a browser start refused at the ceiling while this start carries every browser (F4 iii)', answer: 'no-remove' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (sessionLive(cur.sessionId) || comes(cur.sessionId)) {', what: 'the window attach that takes a lease from a holder not live (F6)', answer: 'roads' },
    { file: 'src/ws-handler.js', pin: 'alive: (sid) => activeSessions.has(sid) || !!(roadOf && roadOf(sid))', what: 'the layout\'s shrink (a page\'s save, F6)', answer: 'roads' },
  ];
  // r11153 F7: THE CENSUS CLOSED BEYOND server.js's TIMERS — every read of the live set in the files the removers live in, counted by a
  // search; a file the search finds that this table does not name, or a count that moved, is red until the table says what it is
  const LIVE_READ = /activeSessions\.has\(|!activeSessions\.get\(|liveKeys\(\)|sessionLive\(/g;
  const SEARCHED = () => ['server.js', ...fs.readdirSync(path.join(REPO, 'src/server')).filter((f) => f.endsWith('.js')).map((f) => 'src/server/' + f), ...fs.readdirSync(path.join(REPO, 'src')).filter((f) => /^ws-.*\.js$/.test(f)).map((f) => 'src/' + f), 'src/accounts.js'];
  const READS = {
    'server.js': [2, 'the aged files\' sweep (its isActive, its attach configs\' loop) — on the roads (rows above)'],
    'src/server/boot-restore.js': [3, 'the daemon pipe re-open (no start calls it): a conversation already live is not opened twice — no remover; the hub\'s word on one session a page names (sessionWordOf, 主开发 r13614 / r13622: its id, then its socket, in the live map) — a read for a page, no remover'],
    'src/server/bridge-watch.js': [1, 'a catch-up poll of ONE conversation stops itself once that conversation is not live — its own timer'],
    'src/server/browser-keeper.js': [4, 'the keeper\'s own live keys (its list rows, the daemon census, the reconcile) — carrying the open roads\' keys and, while the holders are not known, every lease and handle (rows above)'],
    'src/server/browser-kept.js': [4, 'the kept browsers\' live keys — every read fails closed (a throw: nothing ends, nothing is removed); the wiring\'s keys are on the roads (row above)'],
    'src/server/conversation-deliver.js': [1, 'a wake for an ended conversation, while what its conversation is called now is not known (row B-8893): asked only of the session it was resumed as, and a miss, so also one a restart has not brought back yet, keeps the wake waiting and is asked again; nothing is dropped, nothing starts on it — no remover (a wake whose start was refused for an open terminal, row B-0848, reads what that terminal runs by its session: ended, or gone on, that start is asked again before its pause is over, and judges it anew — no remover either)'],
    'src/server/conversation-ops.js': [2, 'a person\'s verb resolving its own target id — a lookup, no remover'],
    'src/server/design-engine.js': [1, 'a design asset\'s conversation resolved by its id — a lookup, no remover'],
    'src/server/doc-engine.js': [2, 'a doc verb\'s asker and owner resolved — a verb path, no remover'],
    'src/server/end-proposals.js': [1, 'the end proposals\' sweep resolves a card ONLY on the fact that every conversation on it ended (a stopped record) — never on a miss in the live set'],
    'src/server/inbox-reopen.js': [1, 'a reopen that finds its conversation already live — a lookup'],
    'src/server/memory-pressure-watch.js': [1, 'the note about a conversation\'s own Chrome processes asks whether THAT conversation is live before it is told: a miss tells nobody at this look and is asked again at the next — no remover (B-0bb2)'],
    'src/server/mounts-plugins-wiring.js': [2, 'a plugin caller\'s scope looked up; the facts digest\'s own memory trimmed (the process\'s memory, empty after any restart)'],
    'src/server/queue-putback.js': [4, 'row B-cf46: the box of a conversation\'s ended run goes on with its next one unless the ended run is live (again), asked for the one run a create or the re-adoption names; a page\'s late save under it asks the same, and which of the runs that followed is live; what waited at an end (row B-b79a) goes into the box of the one that is — a miss moves words from one box to the next, never removes a run'],
    'src/server/search-index.js': [1, 'the one-time heal of doubled typed rows (row B-8685) hands the worker the conversations live right then, read before each step: one still coming back from the restore reads not live, and the heal removes ROWS OF THE DERIVED SEARCH INDEX ONLY, in that conversation — a hash-keyed row whose exact words a record-keyed row of the same person there already holds (at most 2000 a call), the row of a card drawn at a delivery whose words a record there is the record of (主开发 r16354), and, until its first flush after the restore, a same-words row of a send the program never took, which returns at that flush; no transcript, no card, no record-keyed row, no other conversation: a derived view, never a product loss (lane bl-chat-a\'s answer, 主开发 r12020 (D))'],   // r12020 (D)
    'src/server/session-stdout.js': [7, 'a conversation\'s own output and exit handlers asking whether IT is still the live one (replaced, torn down) — never another conversation\'s; the ended one\'s files are put away only where its id is not live again (buryEnd: a miss there is the end this process just made, never a boot not back yet)'],
    'src/server/task-groups-wiring.js': [1, 'row B-f2a0: at the lift of a Task Groups file that could not be read at an id change, a fork that was live at that change, in this same process, and is not any more has ended: a mark nobody will take is dropped. Asked only of forks this hub had live itself, never of one a restart has not brought back'],
    'src/server/usage-pool-engine.js': [18, 'the sweep\'s own mark of what it wrote of a window that went on, trimmed of ended conversations (B-8c35: memory, empty after any restart), the pool\'s own memories trimmed of ended conversations (empty after any restart; + the strip\'s last way back, B-54e3 U1c; + how long a restart that gave way rests, and one its page did not make, B-4b27), a lift\'s look for the id a conversation runs under now (B-b189: none found, its own old link or the default is asked, and again in half a minute), whether one that follows the default still runs (B-b189: found ended, it is let go only at the tenth look in a row, five minutes; the place is memory, so a start of the hub begins with none), a restart\'s own exit wait, the ladders\' own ids, a turn\'s isAlive — the try recovery is on the roads (rows above), its bound sending a live conversation\'s try to its own turn (r11273 G1)'],
    'src/server/webui-pids.js': [2, 'the pids cache\'s own memory (the held pids of live conversations) — the process\'s memory'],
    'src/server/window-fill-engine.js': [2, 'a fill ask ends when its asker ended (sessionLive false; unknown is live) — an ask made in this process by a conversation of this hub'],
    'src/server/window-targets-engine.js': [8, 'the window leases: the reconcile, the agent browsers\' end and the attach on the roads (rows above; the attach\'s refusal names a holder not back yet, r11273 G4); the others skip a holder that is not live (nothing removed) or say it in a view'],
    'src/ws-create.js': [2, 'a retry of ITS conversation\'s thread capture stops once that conversation is not live; the adoption guard of records 3933 and 3941 (lane lg-rewind) asks only about its own conversation before it adopts the thread — no remover'],   // r12020 (D): 1 -> 2
    'src/ws-handler.js': [3, 'a kill resolving its own target, a pty\'s own exit handler, the layout\'s shrink (on the roads, row above)'],
  };
  const readsOf = (src) => (String(src).match(LIVE_READ) || []).length;
  // a pin matches where its first line is and the lines after it hold the rest (pins may span lines)
  const censusOf = (lines) => {
    const lineOf = (pin) => { const first = pin.split('\n')[0], n = pin.split('\n').length, hits = []; for (let i = 0; i < lines.length; i++) if (lines[i].includes(first) && lines.slice(i, i + n).join('\n').includes(pin)) hits.push(i + 1); return hits; };
    const timerLines = lines.map((l, i) => (/\bset(Timeout|Interval)\(/.test(l) ? i + 1 : 0)).filter(Boolean);
    const covered = new Set(); for (const r of [...ROWS, ...LISTEN]) for (const n of lineOf(r.timer || r.pin)) covered.add(n);
    return { timerLines, bare: timerLines.filter((n) => !covered.has(n)), lost: [...ROWS, ...LISTEN].filter((r) => !lineOf(r.timer || r.pin).length).map((r) => r.what), twice: [...ROWS, ...LISTEN].filter((r) => lineOf(r.timer || r.pin).length > 1).map((r) => r.what) };
  };
  const C = censusOf(SRV), unanswered = [...ROWS, ...LISTEN, ...MODULE].filter((r) => !r.answer).map((r) => r.what);
  ok(!C.bare.length && !C.lost.length && !C.twice.length && !unanswered.length, `every timer line of server.js (${C.timerLines.length}) has a row with its answer; every row's pin is in the file once`, { bare: C.bare.map((n) => `${n}: ${SRV[n - 1].trim().slice(0, 90)}`), lost: C.lost, twice: C.twice, unanswered });
  const modLost = MODULE.filter((r) => { try { return !fs.readFileSync(path.join(REPO, r.file), 'utf8').includes(r.pin); } catch { return true; } }).map((r) => `${r.file}: ${r.what}`);
  ok(!modLost.length, `every remover inside a module (${MODULE.length}) is where its row says`, modLost);
  ok([...ROWS, ...LISTEN, ...MODULE].filter((r) => r.answer === 'roads').length === 17, `seventeen rows wait on the roads (the unit's nine — the try recovery's timer and its judgement, the aged files, the keeper's and window leases' boot, the pool links, the keeper's live keys and its not-known rule, the window leases' reconcile, the agent browsers' end — and the follow's eight: the held tries' bound, F1, F2, F3, the kept browsers' sweep, the daemon census, the window attach, the layout's shrink)`);
  {
    const found = Object.fromEntries(SEARCHED().map((f) => { let t = ''; try { t = fs.readFileSync(path.join(REPO, f), 'utf8'); } catch { } return [f, readsOf(t)]; }).filter(([, n]) => n > 0));
    const unnamed = Object.keys(found).filter((f) => !READS[f]), moved = Object.keys(READS).filter((f) => (found[f] || 0) !== READS[f][0]).map((f) => `${f}: ${found[f] || 0} (table ${READS[f][0]})`);
    ok(!unnamed.length && !moved.length && Object.values(READS).every(([, why]) => typeof why === 'string' && why.length > 20), `every read of the live set in the removers' files is counted and named (${Object.keys(found).length} files, ${Object.values(found).reduce((a, b) => a + b, 0)} reads) — a new one is red until this table says what it is`, { unnamed, moved });
    const planted = readsOf(fs.readFileSync(path.join(REPO, 'src/server/end-proposals.js'), 'utf8') + "\nfor (const k of keys) if (!activeSessions.has(k)) drop(k);\n");
    ok(planted === READS['src/server/end-proposals.js'][0] + 1, `RED (a remover planted in a module — a new read of the live set): the search counts it (${planted} where the table says ${READS['src/server/end-proposals.js'][0]})`);
  }
  // a NEW timer with no answer is red: the census over a planted server.js
  {
    const planted = [...SRV.slice(0, 1600), "setTimeout(() => { for (const k of fs.readdirSync('x')) if (!activeSessions.has(k)) fs.unlinkSync(k); }, 15000);", ...SRV.slice(1600)];
    const P = censusOf(planted);
    ok(P.bare.length === 1 && planted[P.bare[0] - 1].includes('fs.unlinkSync(k)'), `RED (a new timer planted that unlinks by the live set, no row): the census names it — line ${P.bare[0]}`, P.bare);
  }
} catch (e) {
  fail++; console.error('  ✗ the suite threw: ' + ((e && e.stack) || e));
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
