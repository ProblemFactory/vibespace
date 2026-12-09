#!/usr/bin/env node
// THE REMOVERS ON THE RESTORE's OWN FACT (主开发 r10903 (2) / r10918, lane hub-loop-stalls; src/server/boot-restore.js roadOf / openRoads /
// onRoadClosed / whenRoadsKnown). A remover that reads the live set judges a conversation only once THAT conversation's own road into the
// live set is closed: a survivor of this hub at the restore's last batch and its own late registration; a paired machine's conversation
// at its machine's own answer at the re-adoption. Not known (the probe pass still held, the restore not reached): every road open.
//   ① A HELD PASS: while the probe pass is held (its fuser answers after a second) the roads are not known — the per-session pool links'
//      sweep (src/accounts.js sweepSessionPoolLinks) and the window leases' boot drop (src/server/window-targets-engine.js) remove
//      nothing. RED this tip's calls (no road): every link unlinked, every lease dropped — the live set is still empty then.
//   ② A PAIRED MACHINE's CONVERSATION BEFORE ITS RE-ADOPTION (its record `<sock>.json.orphan`, its machine not asked yet): once the
//      restore ran, the local survivors' roads are closed, its road stays open («machine») and its browser key is among the open ones
//      — its link and its lease kept, while a conversation that is gone (no socket, no record) is judged and removed. RED this tip's
//      calls: its link unlinked and its lease dropped too.
//   (the late road — a survivor listed under its socket's name — is held in test-restore-reads ③; the try recovery in
//    test-pool-mark-proof's restart cell)
//   ③ THE CENSUS (r10918 (4)): every timer server.js arms and every step of the listen that reads the live set and can remove, end,
//      unlink or drop is a row — on the roads' fact, or named with why it cannot be reached; a timer line of server.js with no row is
//      red, and so is a row whose pin is gone.
// Run: node scripts/test-live-set-roads.mjs
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { scratch } from './scratch.mjs';
const require = createRequire(import.meta.url);
const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let pass = 0, fail = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError('ok(cond, name): the condition is not a boolean — the arguments are swapped'); if (typeof n !== 'string') throw new TypeError('ok(cond, name): the name is not a string'); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n      ' + JSON.stringify(extra).slice(0, 1500) : '')); } return c; };
const DIR = scratch('live-set-roads');
const BR = require(path.join(REPO, 'src/server/boot-restore.js'));
const { AccountManager } = require(path.join(REPO, 'src/accounts.js'));
const WTE = require(path.join(REPO, 'src/server/window-targets-engine.js'));
const within = (p, ms) => { let t = null; const bound = new Promise((r) => { t = setTimeout(() => r('late'), ms); }); return Promise.race([p, bound]).finally(() => clearTimeout(t)); };
const quietly = async (fn) => { const l0 = console.log, w0 = console.warn; console.log = console.warn = () => { }; try { return await fn(); } finally { console.log = l0; console.warn = w0; } };

// ── a restore's folders: two local survivors, one paired machine's conversation kept as `.json.orphan`; its fuser held a second ──
const ORPHAN = { sock: 'cw-9-1793300009000', id: 'sess-9-1793300009000', key: 'bk-0000abcd' }, GONE = 'sess-77-1793300077000';
function sceneOf(tag) {
  const d = path.join(DIR, tag), bin = path.join(d, 'bin'), SOCK = path.join(d, 'sockets'), META = path.join(d, 'meta'), BUF = path.join(d, 'buffers');
  for (const x of [bin, SOCK, META, BUF]) fs.mkdirSync(x, { recursive: true });
  fs.writeFileSync(path.join(bin, 'fuser'), '#!/bin/sh\nsleep 1\necho 4242\nexit 0\n', { mode: 0o755 });   // THE HELD PASS: each ask answers after a second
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
  return { d, bin, api, active, ids, all: [...ids, ORPHAN.id, GONE] };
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
  console.log('① A HELD PASS: the roads not known while the probe pass is held — nothing removed; RED this tip\'s calls: everything removed');
  const sc = sceneOf('held');
  const p0 = process.env.PATH; process.env.PATH = sc.bin + ':' + p0;
  let probe = null;
  try { probe = quietly(() => sc.api.probeSockets()); } finally { /* PATH restored after the pass below */ }
  // the clocks fire while the pass is held: each remover, as its own timer would call it now
  const heldRoads = { road: sc.api.roadOf(sc.ids[0]), done: sc.api.openRoads().done };
  const linksCure = linksOf(path.join(sc.d, 'cure'), sc.all), linksRed = linksOf(path.join(sc.d, 'red'), sc.all);
  const nCure = linksCure.am.sweepSessionPoolLinks(new Set(sc.active.keys()), { open: (k) => !!sc.api.roadOf(k) }), nRed = linksRed.am.sweepSessionPoolLinks(new Set(sc.active.keys()));
  const holders = [sc.ids[0], ORPHAN.id, GONE];
  const wCure = bootOf(leasesOf(path.join(sc.d, 'wc'), holders), sc.active, (id) => sc.api.roadOf(id)), wRed = bootOf(leasesOf(path.join(sc.d, 'wr'), holders), sc.active, null);
  const held = { live: sc.active.size, ...heldRoads };
  await probe; process.env.PATH = p0;
  ok(held.live === 0 && held.road === 'restore' && held.done === false, `while the pass is held the live set is empty and the roads are NOT KNOWN (a survivor's road «${held.road}»)`, held);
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
    { pin: 'held = markTryRecover({ roadOf })', what: 'THE TRY RECOVERY (90 s)', answer: 'roads' },
    { pin: 'const { turnDigest } = require(\'./src/server/turn-facts.js\'); let lastTurns', what: 'the turns\' digest broadcast', answer: 'no-remove' },
    { pin: 'setInterval(() => { require(\'./src/reading-repair.js\').prefetchAnchorRows', what: 'the hourly identity repair (the accounts\' readings)', answer: 'not-the-live-set' },
    { pin: 'setTimeout(() => { try { bridgeWatch.bootSweep(); bridgeWatch.start();', what: 'the dead bridge\'s boot sweep', answer: 'armed after the restore\'s registration: it ends a dead server\'s attach clients found by their parent process, never by the live set, and waits for a live survivor\'s first byte first' },
    { pin: 'setTimeout(() => { const go = () => Promise.resolve().then(() => readoptOrphanKeeperSessions())', what: 'the re-adoption of paired machines\' conversations', answer: 'no-remove' },
    { pin: 'let swept = require(\'./src/server/wrapper-files.js\').sweepAgedWrapperFiles(BUFFERS_DIR, { cutoff, isActive:', what: 'THE AGED FILES\' SWEEP (30 s): buffers, side files, attach configs', answer: 'roads', timer: 'setTimeout(() => {\n    const cutoff = Date.now() - 7 * 86400000;' },
  ];
  const LISTEN = [
    { pin: 'restoreSessions(); hub.turn(() => { bootBrowserKeeper(); bootWindowLeases();', what: 'THE BROWSER KEEPER\'s and THE WINDOW LEASES\' boot drops', answer: 'roads' },
    { pin: 'whenRoadsKnown().then((f) => { if (!f.done) return; try { const n = accounts.sweepSessionPoolLinks(new Set(activeSessions.keys()), { open: (k) => !!roadOf(k) });', what: 'THE PER-SESSION POOL LINKS\' sweep', answer: 'roads' },
    { pin: 'require(\'./src/server/local-index.js\').configure({', what: 'the person\'s CLI index (data/bin/vibespace)', answer: 'a derived view written from the live set: a survivor not live yet is a row that comes back as it joins; nothing of the conversation is removed' },
  ];
  const MODULE = [   // the removers inside modules, armed by their own create or boot (each read in its file)
    { file: 'src/ws-create.js', pin: 'browserEnvOf()?.sweep(new Set([...activeSessions.values()].map((s) => s && s._browserKey).filter(Boolean)));', what: 'the browser links\' sweep (20 s at the handler\'s registration)', answer: 'its own records\' half: every conversation record\'s browser key on disk joins the live set, a record it cannot read and it removes nothing (src/server/browser-env.js sweep) — a survivor\'s record stands all through the pass; a paired machine\'s conversation has no hub-side browser object (主开发 r10918 (1): not moved)' },
    { file: 'src/server/mounts-plugins-wiring.js', pin: 'for (const k of openRoads().keys) out.add(k);', what: 'the browser keeper\'s live keys (its lease reconcile at boot and at its tick, its children, its daemon census)', answer: 'roads' },
    { file: 'src/server/browser-keeper.js', pin: 'if (!holdersKnown()) {', what: 'the browser keeper while the roads are not known', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (comes(l.sessionId)) continue;', what: 'the window leases\' reconcile (boot, tick)', answer: 'roads' },
    { file: 'src/server/window-targets-engine.js', pin: 'if (!own && !endedId && comes(opener)) continue;', what: 'the agent browsers\' opener-ended sweep', answer: 'roads' },
    { file: 'src/server/usage-pool-engine.js', pin: 'if (roadOf && t.sid) {', what: 'the try recovery\'s judgement', answer: 'roads' },
    { file: 'src/server/auto-resume.js', pin: 'restoreSettled()', what: 'the auto-resume tick\'s «gone»', answer: 'its own «restore settled» (the restore and the re-adoption settled) — a conversation not live before it is not «gone»' },
  ];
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
  ok([...ROWS, ...LISTEN, ...MODULE].filter((r) => r.answer === 'roads').length === 9, 'nine rows wait on the roads (the try recovery\'s timer and its judgement, the aged files, the keeper\'s and window leases\' boot, the pool links, the keeper\'s live keys and its not-known rule, the window leases\' reconcile and the agent browsers\' end) — a row moved off them is red');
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
