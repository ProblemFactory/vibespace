#!/usr/bin/env node
// OWNER RULING A (2026-09-26, "A吧") ON THE REAL BINARY: a named browser profile is usable by ALL of the owner's
// conversations — ONE Chrome per profile, a second conversation JOINS it, one driver at a time, the user's pick is the
// authorization, a refusal names a button. The heavy half of test-browser-share-model (which drives the same keeper and
// routes over a fake binary with patched-copy controls). Here: the REAL keeper, routes, live-view bridge and shipped
// `vibespace-browser` on a scratch instance (its own HOME, XDG_RUNTIME_DIR and data/, an in-process express server on
// port 0, stub sessions — no agent CLI, no vendor call) + the real agent-browser 0.38.1 + a real headless Chrome:
//   ① conversation 1 `new work`, `use work`, browses; the USER pins work for conversation 2 (a rung-D session) and its
//      first bare command browses ⇒ the SAME Chrome (a process census on the directory: exactly one), each on its own
//      tab, no SingletonLock anywhere, both strips list work (the strip model), the live view answered
//   ② lane browser-windows (2026-10-01): TWO CONVERSATIONS AT ONCE — each conversation's tab is in a window of its own
//      (Chrome's own Browser.getWindowForTarget), conversation 2's command answers WHILE conversation 1's `wait 4000` runs
//      (no browser_busy: the drive claim is gone), each `tab list` names only its own tabs
//   ③ the user takes over conversation 2's WINDOW from its live view (the real bridge): conversation 2 browser_paused,
//      conversation 1 in its own window RUNS ON (userW's D-payments, inc 2026-10-01); the handback frees conversation 2
//   ③c conversation 1's `tab new` opens a NEW window of its own; its live view's chips: watching ⇒ the VIEW moves (the
//      agent's current tab untouched), driving ⇒ the real switch; its tab put behind a popup ⇒ the view says it paints
//      nothing and polls its picture (U0b, userW's inc-muqdohf0-hkjc), the driving chip brings it forward
//   ④ "Who can use it" is a LIST (2026-09-27): "Only these: [Task Group G, First chat]" ⇒ conversation 2 (in G) opens work
//      through its group (one Chrome, its own tab), conversation 3 refused not_owner with the list sentence and the CLI's
//      way-out line (no command line, no temporary browser); the user adds conversation 3 ⇒ admitted; the user unbinds
//      conversation 2 from G ⇒ its next command refused and its tab gone (a census of Chrome's own page targets);
//      `profiles` prints the five `used by:` forms
//   ⑤ Rename; Delete… with two pins ⇒ the warning's count, every pin cleared, the browser stopped, the directory set aside
//   ⑥ the migration `2026-09-browser-profiles-who-list` over a PRE-LIST registry (a "bank" kept to conversation 1 and
//      conversation 2's USER pin made after that — yesterday's authorization): refused before the fold (the CONTROL), then
//      conversation 2 opens it through the LIST — one real Chrome
//   ⑦ B-f7ab the LATE KEY: a session created WITHOUT a key (the pre-feature spawn: key, pairs, config stripped after
//      create) runs `vibespace-browser open <local url>` from a shell with no browser pairs ⇒ it succeeds (the first
//      command minted the key, said once), the binding names that conversation, the live view + the fact name the browser
//   ⑨ lane browser-resume (§3.9): a conversation's own (rung D) browser runs on its KEPT directory — a persistent cookie
//      is sent again by a NEW browser after the turn-idle stop; CONTROL: keeping off loses it (the pre-lane shape)
//   (⑧ lane-cloak's anti-bot rung left with that backend — lane engine-spi-egress L3; an engine plugin's own launch under
//      its egress list is test-browser-builds' and test-browser-mediation-chrome ⑨b's)
// SKIPs with evidence without the real binary (a VibeSpace shim first on PATH is skipped, like the runtime does) or a
// chrome. ~60-120 s. The suite reaps only processes that name ITS scratch root.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, driverArgs, endRootedProcesses } from './scratch.mjs';
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { endId } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { createHeld, holdBrowserRecords, askDriverDaemon, driverSocketRoot, holdSocketDaemons, endHeld, verdict, sameProcess, withoutSession, boundedStop, ownProcesses, armSignalEnd, verdictJudged, driverEnv, nameRoad, heldTable , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8217 / r8222): the run's own facts, ended by identity
import { verdictOf, gateOf } from './lib/check.mjs';
import { handedBrowser, handOn, whoAnswered } from './lib/browser-handed.mjs';   // 主开发 r19255: a browser named from outside, and which one answered
const require = createRequire(import.meta.url);
const landedU5b = () => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { } };   // lane lg-store-writes U5b: browser-profiles.json is the store writer's — a read or a fixture write of the FILE lands what the writer owes first (the release's order)
const REPO = new URL('..', import.meta.url).pathname;
const B = require('../src/browser-profiles.js');
const K = require('../src/server/browser-keeper.js');
const F = require('../src/browser-facts.js');
const S = require('../src/browser-stream.js');
const WIN = require('../src/browser-windows.js'); // verify r1 T2 ⑧: the per-holder window census (the red cell)
const BE = require('../src/server/browser-env.js');
const express = require('express');
const { WebSocket } = require('ws');

const HANDED = handedBrowser(), WHO = whoAnswered(HANDED);   // null, and to the letter as before, where none is named
let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + (typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 1200) : '')); } return !!c; };
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const J = (x) => JSON.stringify(x);
const CMDLINE_RE = /`?vibespace-browser (new|use|pin|detach)\b/;
// a VibeSpace session shell exports its own spawn pairs (AGENT_BROWSER_CONFIG replaces the binary's config search) — never inherited
const ROOT = scratch('browser-share');
const KXD = scratch('bsx'); // a SHORT socket root (the 103-byte socket path limit)
fs.rmSync(ROOT, { recursive: true, force: true });
const KH = path.join(ROOT, 'h'), DATA = path.join(ROOT, 'data'), CWD = path.join(ROOT, 'cwd');
for (const d of [path.join(KH, '.agent-browser'), DATA, CWD, KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const ROOT_TMP = path.join(ROOT, 'tmp'); fs.mkdirSync(ROOT_TMP, { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8537 F4) with B-2241: the temp folder every program of the run is handed is the run's own, never the session's — the scrub on the next line sets it as TMPDIR (driverEnv's tmp), the shipped CLI's run directory included
const BASE_ENV = driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: ROOT_TMP });   // B-1279 (主开发 r8537 F4): never the session's bus, displays, runtime or temp folders   // 主开发 r9710: ONE folder — the root cleared first, then the scrub handed the temp folder that stays
fs.writeFileSync(path.join(KH, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs() }), { mode: 0o600 });   // B-8695: the driver's own Chrome resolves no name off the box (scratch.mjs DRIVER_NAMES; the product carries a person's config `args`)
handOn(KH, HANDED);
const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
const quiet = { log() { }, warn() { }, error() { } };
// B-1279 (主开发 r8217 / r8222): EVERY KIND this suite starts, by a fact the run holds — never a listing of the machine's processes.
// - each keeper's record (data/browser-profiles.json in DATA and in ⑥'s second instance, tied by its socket folder under ROOT or
//   KXD): the driver's daemon with its process group, the browser it recorded, and their own children read while they live (the product's own stop leaves no crash handler
//    — lane bl-vault's row one, 主开发 r8502 (a child read while the browser lives is the net));
// - each conversation's own daemon on a shared profile (its lease): the live keeper's record of that profile's browser names its
//   namespace and socket root, the lease names the conversation (the product's session name for its key) — the driver is asked
//   for that session (launch-free), its answer tied under the roots;
// - held right after every command, route call and attach of the legs (while what they started lives) and again at the end; what
//   is held is ended by identity, then the shared narrowed end over both roots; the suite's own verdict line counts what stands.
const REAL_AB = (() => { try { return F.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
const saidOnce = new Set();
const held = createHeld({ say: (m) => { if (!saidOnce.has(m)) { saidOnce.add(m); console.error(`  ${m}`); } } });
const ROAD = nameRoad(held, "the keeper's stop of every profile and every conversation's own browser, before its shutdown");   // B-1279 (主开发 r8789): the product road that ends every browser this run starts, named before any starts
const keepers = new Set(), leasesAsked = new Map();
const holdNow = (force = false) => {
  const stores = [DATA, path.join(ROOT, 'inst2', 'data')].filter((d) => fs.existsSync(path.join(d, 'browser-profiles.json')));
  try { holdBrowserRecords(held, [ROOT, KXD], stores); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
  for (const kp of keepers) {
    let reg = null; try { reg = kp._reg(); } catch { reg = null; }
    if (!reg || !Array.isArray(reg.leases)) { held.leave('a keeper\'s registry has no leases list: its conversations\' daemons were not asked'); continue; }
    for (const l of reg.leases) {
      const rec = reg.browsers && reg.browsers[l.profileId];
      if (!rec || !(Number(rec.pid) > 1)) continue;   // no browser of the profile runs: no conversation's daemon on it
      if (!rec.ns || !rec.socketDir) { held.leave(`the record of ${l.profileId} names no namespace or socket root: the lease of ${l.browserKey} was not asked`); continue; }
      // a lease whose daemon was held is never asked again (主开发 r8679: alive it stays held; seen ended, nothing is asked of it — the
      // end's ask by socket names any daemon of its session after it); one that answered «none» a moment ago is not asked again within
      // 3 s unless the leg is about to stop what it holds (force), and only while its profile's browser runs
      const key = `${l.profileId}|${l.browserKey}`, was = leasesAsked.get(key);
      if (was && (was.id || (!force && Date.now() - was.at < 3000))) continue;
      try {
        const id = askDriverDaemon(held, { bin: REAL_AB, env: { ...kenv, AGENT_BROWSER_SOCKET_DIR: driverSocketRoot(rec.socketDir, rec.ns), AGENT_BROWSER_NAMESPACE: rec.ns, AGENT_BROWSER_SESSION: B.sessionNameFor(l.browserKey) }, roots: [ROOT, KXD], what: `the lease of ${l.browserKey} on ${l.profileId}` });
        leasesAsked.set(key, { id, at: Date.now() });
      } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
    }
  }
  WHO.look(held);
};
// B-1279 (主开发 r8988): each conversation's own session daemon held by its socket under the run after every CLI command (the end's
// road, each ask bounded; only a socket whose daemon is not already held is asked) — so the end's line names nothing fresh, and a
// fresh name there means something again (the roll leg's own daemon lives through its pod deaths and the keeper's early stop)
const holdSessions = () => { try { holdSocketDaemons(held, { bin: REAL_AB, env: kenv, roots: [ROOT, KXD].filter((r) => r && fs.existsSync(r)), timeoutMs: 3000, onlyNew: true }); } catch (e) { console.error(`  the ask by socket: ${e && e.message}`); } };
const sleepSync = (ms) => { try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { /* none */ } };
let endDone = null;
/** the end: hold what lives now, end what is held by identity, then the shared narrowed end over both roots → the verdict */
function endAll() {
  try { holdNow(); } catch { /* best effort */ }
  // B-1279 (主开发 r8679 / r8685): the end asks the driver only where a daemon's own socket stands under the run's socket roots — a
  // daemon a leg bore that no record or lease names is named by its socket; what its own asks bore is held; the verdict after it
  try { const sk = holdSocketDaemons(held, { bin: REAL_AB, env: kenv, roots: [ROOT, KXD] }); console.log(`  · the end's ask by socket: ${sk.sockets} session socket(s) under the run; held by it and by nothing before: ${sk.fresh.length ? sk.fresh.map((y) => `${y.session} (pid ${y.pid})`).join(', ') : 'none'}`); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }   // 主开发 r8700: it says each session it held
  let ended = { signalled: [], hard: [] };
  try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  for (const r of [ROOT, KXD]) { try { endRootedProcesses(r); } catch (e) { console.error(`  the shared end: ${e && e.message}`); } }
  return { ended, v: verdict(held) };
}
function cleanup() {
  if (!endDone) endDone = endAll();
  for (let i = 0; i < 5; i++) { sleepSync(i ? 250 : 400); try { fs.rmSync(ROOT, { recursive: true, force: true }); fs.rmSync(KXD, { recursive: true, force: true }); } catch { /* retry */ } if (!fs.existsSync(ROOT) && !fs.existsSync(KXD)) break; }
  if (fs.existsSync(ROOT) || fs.existsSync(KXD)) console.error(`  ! scratch ${ROOT} / ${KXD} could not be removed`);
}
process.on('exit', cleanup);
armSignalEnd(() => { cleanup(); return endDone; });   // B-1279 (主开发 r8537): the signals run the same end under the shared road and print its verdict
/** Chrome rewrites its process title — /proc/<pid>/cmdline is then ONE space-joined string; the MAIN browser process has no --type= */
const chromesOn = (dir) => ownProcesses({ roots: [ROOT, KXD], needle: ` --user-data-dir=${dir} `, without: ' --type=' }).length;   // B-1279 (主开发 r8537 F2): the one read-only reader — the run's own folder in a command line, never an environment, no signal

console.log('— owner ruling A on the real binary: one Chrome per profile, a second conversation joins it');
const facts = F.createBrowserFacts({ env: kenv });
let ver = null; try { ver = await facts.probeVersion(); } catch { ver = null; }
const version = typeof ver === 'string' ? ver : (ver && ver.version) || facts.lastVersion() || null;
const CHROME = HANDED ? HANDED.program : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!version) { skip(`${DRIVER.skip} the real agent-browser is not on PATH (only the VibeSpace shim, or nothing) — every leg needs it (probe: ${JSON.stringify(ver)})`); }
else if (!CHROME) { skip('no chrome on this box'); }
else await (async () => {
  const conv = {}; // browserKey → { turn, name }
  const KA = 'bk-0000d001', KB = 'bk-0000d002', KC = 'bk-0000d003';
  const live = new Set([KA, KB, KC]);
  // "Who can use it" (2026-09-27): the Task Groups each conversation belongs to NOW (the wiring's live store rule) + keys
  // whose store read throws
  const groupsOf = new Map(), unreadable = new Set();
  const taskDeps = { taskIdsForKey: (bk) => { if (unreadable.has(bk)) throw new Error('fake: the task store is unreadable'); return { ids: groupsOf.get(bk) || [], unreadable: false }; }, taskInfo: (id) => (id === 'T-G' ? { title: 'Ops', archived: false } : null) };
  const k = K.create({ ...socketPlaces(), daemonTable: heldTable(held), ...taskDeps, dataDir: DATA, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: kenv }), facts, log: quiet, install: false, conversationFacts: (bk) => conv[bk] || { turn: null, name: null } });
  keepers.add(k);   // B-1279: its registry names the conversations' leases (holdNow)
  const be = BE.create({ ...socketPlaces(), dataDir: DATA, homeDir: KH, serverNotice: null, telemetry: null, log: { warn() { }, log() { } }, env: { XDG_RUNTIME_DIR: KXD } });
  const mkSession = async (bk, name, n) => { const e = await be.envFor({ browserKey: bk, integrationOn: true, remote: false, cwd: CWD }); return { agentToken: 'vsst_' + String(n).repeat(24), _browserKey: bk, _browserVariant: e.variant, _browserEnv: e.pairs.slice(), name, webuiName: name, mode: 'chat', createdAt: Date.now() }; };
  const s1 = await mkSession(KA, 'First chat', 1), s2 = await mkSession(KB, 'Second chat', 2), s3 = await mkSession(KC, 'Third chat', 3);
  for (const s of [s1, s2, s3]) conv[s._browserKey] = { turn: 'idle', name: s.name };
  const active = new Map([['sess-1', s1], ['sess-2', s2], ['sess-3', s3]]);
  const notices = [];
  const R = require('../src/routes/browser.js');
  R.setup({ keeper: k, activeSessions: active, browserEnv: () => be, adoptRoots: { homeDir: KH, dataDir: DATA }, notice: (sid, s, nn) => notices.push({ sid, n: nn }), persistPin: () => { },
    tasksForSession: (s) => { if (unreadable.has(s && s._browserKey)) throw new Error('fake: the task store is unreadable'); return groupsOf.get(s && s._browserKey) || []; } });
  const TR = require('../src/routes/browser-trace.js');
  const trace = require('../src/server/browser-trace.js').create({ dataDir: DATA, homeDir: KH, keeper: k, bridge: null, serverSetting: () => undefined, broadcast: () => { }, log: quiet });
  TR.setup({ keeper: k, trace, activeSessions: active, releaseProfile: (id) => R.releaseProfile(id), unpinProfile: (id) => R.unpinProfile(id), pinFilesBack: (id) => R.pinFilesBack(id), notice: (sid, s, nn) => notices.push({ sid, n: nn }), keyForPickedSession: (id) => R.keyForPickedSession(id) });
  const bridge = require('../src/server/browser-stream.js').create({ keeper: k, activeSessions: active, requestAuthed: () => true, log: quiet });
  const app = express(); app.use(express.json());
  // lane browser-resume (§3.9): a page that sets a PERSISTENT cookie, and one that shows the cookies it was sent (as its title)
  app.get('/cookie/set', (req, res) => { res.set('Set-Cookie', 'kept=yes-' + String(req.query.v || '').replace(/[^\w-]/g, '') + '; Max-Age=86400; Path=/'); res.type('html').send('<!doctype html><title>set</title><p>set</p>'); });
  app.get('/cookie/get', (req, res) => { res.type('html').send(`<!doctype html><title>cookies:${String(req.headers.cookie || 'none').replace(/[^\w=;-]/g, '')}</title><p>get</p>`); });
  app.get('/page/:name', (req, res) => { res.type('html').send(`<!doctype html><title>${String(req.params.name).replace(/[^\w-]/g, '')}</title><p>${String(req.params.name).replace(/[^\w-]/g, '')}</p>`); });
  app.use(R.router); app.use(TR.router);
  const srv = http.createServer(app);
  srv.on('upgrade', (req, socket, head) => { if (String(req.url || '').startsWith(S.STREAM_PATH)) bridge.handleUpgrade(req, socket, head); else socket.destroy(); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const PORT = srv.address().port, API = `http://127.0.0.1:${PORT}`, PAGE = (n) => `${API}/page/${n}`;
  const j = async (method, p, body) => { const res = await fetch(API + p, { method, headers: body !== undefined ? { 'Content-Type': 'application/json' } : {}, body: body !== undefined ? JSON.stringify(body) : undefined }); let json = null; try { json = await res.json(); } catch { } holdNow(); return { status: res.status, json }; };   // B-1279: held after every route call
  // the shipped CLI reads the ACCOUNT's home off its passwd entry — the scratch HOME stands in for it through a preload
  const pw = path.join(ROOT, 'passwd.cjs'); fs.writeFileSync(pw, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const cli = (s, args) => new Promise((resolve) => execFile(process.execPath, ['--require', pw, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: { ...kenv, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s.agentToken, VIBESPACE_SESSION_CWD: CWD, ...S.pairsToEnv(s._browserEnv) }, cwd: CWD, encoding: 'utf8', timeout: 90000 }, (err, so, se) => resolve({ ok: !err, code: err ? err.code : 0, out: String(so || ''), err: String(se || '') })));
  const lastLine = (r) => (r.out.trim().split('\n').filter(Boolean).pop() || '');
  const titleOf = (r) => { const t = lastLine(r); try { const o = JSON.parse(t); return (o && o.data && (o.data.title || o.data.result)) || t; } catch { return t; } };
  const allOut = [];
  const run = async (s, args) => { const r = await cli(s, args); holdNow(); holdSessions(); allOut.push(r.out + r.err); return r; };   // B-1279: held while what the command started lives
  try {
    // ── ① path A + path B on the real binary ──
    let c = await run(s1, ['new', 'work']);
    const work = k.profileByRef('work');
    ok(gateOf(c.ok) && gateOf(work) && work.owner.kind === 'instance' && work.createdBy === KA && verdictOf(/every conversation of the user's can use it/.test(c.out)), `① conversation 1's agent \`new work\` ⇒ a profile every conversation can use (${version})`, c);
    c = await run(s1, ['use', 'work']);
    ok(verdictOf(c.ok), '① conversation 1 `use work`', c);
    c = await run(s1, ['open', PAGE('WORKA')]);
    const tA = await run(s1, ['get', 'title']);
    ok(gateOf(c.ok) && gateOf(/WORKA/.test(titleOf(tA))) && chromesOn(work.dir) === 1, `① conversation 1 browses in work — its page "${titleOf(tA)}", ONE Chrome on the directory`, { c, tA });
    let r = await j('POST', '/api/browser/pin', { sessionId: 'sess-2', profile: 'work' });
    ok(r.status === 200 && gateOf(r.json.pin) && r.json.pin.by === 'user' && await be.resolvedProfileDir(KB) === be.scratchDirFor(KB), '① the USER pins work for conversation 2 (Session properties) — its own config is NOT re-pointed at the directory (it names only the conversation\'s own kept one — lane browser-resume §3.9)', r.json);
    c = await run(s2, ['open', PAGE('WORKB')]);
    const tB = await run(s2, ['get', 'title']);
    const tA2 = await run(s1, ['get', 'title']);
    ok(gateOf(c.ok) && gateOf(/WORKB/.test(titleOf(tB))) && gateOf(/WORKA/.test(titleOf(tA2))) && chromesOn(work.dir) === 1 && !k.ephemeralFor(KB), `① conversation 2's first bare command opens its pin — the SAME Chrome (${chromesOn(work.dir)} on the directory), its own tab ("${titleOf(tB)}" beside conversation 1's "${titleOf(tA2)}"), no temporary browser`, { c, tB, tA2 });
    ok(!allOut.some((x) => /SingletonLock|exit code: 21/.test(x)), '① no SingletonLock / exit 21 anywhere (the study\'s red live view)');
    const rowsA = S.browserListFor(k.statusFor(KA)), rowsB = S.browserListFor(k.statusFor(KB));
    const wA = rowsA.find((x) => x.profileId === work.id), wB = rowsB.find((x) => x.profileId === work.id);
    ok(gateOf(wA) && gateOf(wB) && wA.owners === 1 && wB.owners === 1 && wA.label === 'work' && wB.label === 'work', '① both conversations\' strips list work, each saying one other conversation holds it (the strip shows for a shared browser)', { wA, wB });
    const view = await k.streamPortFor(S.streamTargetFor({ browserKey: KB, set: k.setFor(KB), profiles: k.list().profiles }));
    ok(gateOf(view.ok) && gateOf(Number.isInteger(view.port)) && chromesOn(work.dir) === 1, `① conversation 2's live view is answered (${view.port}) on the same Chrome`, view);

    // ── ② lane browser-windows: TWO CONVERSATIONS AT ONCE, each in a window of its own (the drive claim is gone) ──
    const VP = require('../src/server/browser-viewport.js');
    const recW = k.browserOf(work.id);
    const pagesW = ((await VP.browserTargets(recW.cdpUrl)).targets || []).filter((t) => t.type === 'page');
    const tWA = pagesW.find((t) => /WORKA/.test(t.title)), tWB = pagesW.find((t) => /WORKB/.test(t.title));
    const winA = tWA ? await VP.windowOf(recW.cdpUrl, tWA.targetId) : null, winB = tWB ? await VP.windowOf(recW.cdpUrl, tWB.targetId) : null;
    ok(winA !== null && winB !== null && winA !== winB && chromesOn(work.dir) === 1, `② ONE Chrome, a window per conversation: conversation 1's page in window ${winA}, conversation 2's in window ${winB} (Chrome's own Browser.getWindowForTarget)`, { winA, winB, pages: pagesW.map((t) => t.title) });
    conv[KA].turn = 'running'; conv[KB].turn = 'running';
    const longA = run(s1, ['wait', '4000']);
    await sleep(400);
    const t2 = Date.now(); const d2 = await run(s2, ['get', 'title']); const d2ms = Date.now() - t2;
    const d1 = await longA;
    ok(gateOf(d1.ok) && gateOf(d2.ok) && gateOf(/WORKB/.test(titleOf(d2))) && !/browser_busy/.test(d2.err) && d2ms < 3000, `② conversation 2's command runs WHILE conversation 1's \`wait 4000\` runs on the same browser — answered in ${d2ms} ms, no browser_busy (measured: one daemon each)`, { d1: d1.err, d2: d2.err, d2ms });
    const lA = await run(s1, ['tab', 'list', '--json']), lB = await run(s2, ['tab', 'list', '--json']);
    const tabsOf = (r) => { try { const o = JSON.parse(lastLine(r)); return (o && o.data && o.data.tabs) || []; } catch { return []; } };
    const urlsA = tabsOf(lA).map((x) => x.url).join(' '), urlsB = tabsOf(lB).map((x) => x.url).join(' ');
    ok(gateOf(lA.ok) && gateOf(lB.ok) && gateOf(/WORKA/.test(urlsA)) && !/WORKB/.test(urlsA) && gateOf(/WORKB/.test(urlsB)) && !/WORKA/.test(urlsB), '② each conversation\'s `tab list` names only its own tabs (the other window\'s are not its)', { urlsA, urlsB });
    conv[KA].turn = 'idle'; conv[KB].turn = 'idle';

    // ── ③ the user takes over from conversation 2's live view (the real bridge) ──
    conv[KA].turn = 'running';
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=sess-2&profile=${work.id}`);
    const inbox = [];
    ws.on('message', (d) => { try { inbox.push(JSON.parse(String(d))); } catch { /* frame */ } });
    await new Promise((res, rej) => { ws.once('open', res); ws.once('error', rej); });
    for (let i = 0; i < 50 && !inbox.some((m) => m.type === 'hello'); i++) await sleep(100);
    ws.send(JSON.stringify({ type: 'takeover' }));
    for (let i = 0; i < 50 && !inbox.some((m) => m.type === 'mode-ack'); i++) await sleep(100);
    const ack = inbox.find((m) => m.type === 'mode-ack');
    const u2 = await run(s2, ['get', 'title']), u1 = await run(s1, ['get', 'title']);
    // lane browser-windows (U2): a takeover is of the WINDOW the view shows — conversation 1, in its own window, runs on
    ok(gateOf(ack) && gateOf(ack.ok) && !u2.ok && gateOf(/\[browser_paused\]/.test(u2.err)) && gateOf(/your window of the "work" browser/.test(u2.err)) && gateOf(u1.ok) && verdictOf(/WORKA/.test(titleOf(u1))), '③ the user takes over conversation 2\'s WINDOW from its live view: conversation 2 browser_paused ("your window of the "work" browser"), conversation 1 in its own window RUNS ON', { ack, u2: u2.err, u1: u1.err });
    ws.send(JSON.stringify({ type: 'handback' }));
    for (let i = 0; i < 50 && inbox.filter((m) => m.type === 'mode-ack').length < 2; i++) await sleep(100);
    ws.close();
    conv[KB].turn = 'idle';
    const u3 = await run(s2, ['get', 'title']);
    ok(gateOf(u3.ok) && verdictOf(/WORKB/.test(titleOf(u3))), '③ the handback frees conversation 2\'s window — conversation 2 acts again', u3);
    conv[KA].turn = 'idle';

    // ── ③c lane browser-windows (U1 + U3 + U0b) on the real binary: a NEW tab opens in a window of its own; the live
    //    view's chips — watching: the VIEW moves (the agent's tab untouched); driving: the real switch; a tab put behind a
    //    popup in its window paints nothing ⇒ the view SAYS it (userW's inc-muqdohf0-hkjc), the chip brings it forward ──
    {
      const n1 = await run(s1, ['tab', 'new', PAGE('WORKA2')]);
      const pg2 = ((await VP.browserTargets(recW.cdpUrl)).targets || []).filter((t) => t.type === 'page');
      const tA1 = pg2.find((t) => t.title === 'WORKA'), tA2 = pg2.find((t) => t.title === 'WORKA2');
      const wA2 = tA2 ? await VP.windowOf(recW.cdpUrl, tA2.targetId) : null;
      // verify r1 T2 ⑧ (the owner: "agent 意外创建多个窗口"): ONE WINDOW PER HOLDER — the second tab opens IN the first tab's window
      // (the opener rule, measured; never a second window, never conversation 2's)
      ok(gateOf(n1.ok) && gateOf(tA1) && gateOf(tA2) && wA2 !== null && wA2 === winA && wA2 !== winB, `③c T2 ⑧: conversation 1's \`tab new\` opens IN ITS OWN EXISTING window (window ${wA2} = its first tab's ${winA}; conversation 2's is ${winB}) — one window per holder, never another conversation's`, { n1: n1.err, pages: pg2.map((t) => t.title) });
      { const census = WIN.windowCensus(await Promise.all(pg2.filter((t) => /^WORKA/.test(t.title)).map(async (t) => ({ holder: 'conv1', windowId: await VP.windowOf(recW.cdpUrl, t.targetId) })))); ok(gateOf(census.conv1) && census.conv1.count === 1 && WIN.multiWindowHolders(census).length === 0, `③c T2 ⑧ the red cell: conversation 1 holds exactly ONE window (${census.conv1 ? census.conv1.count : '?'}) across its ${pg2.filter((t) => /^WORKA/.test(t.title)).length} tabs`, census); }
      const g1 = await run(s1, ['get', 'title']);
      ok(verdictOf(/WORKA2/.test(titleOf(g1))), '③c …and the session is bound to it (its next command runs there)', g1);
      const lv = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=sess-1&profile=${work.id}`);
      const box = []; const frames = [];
      lv.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } m._at = Date.now(); if (m.type === 'frame') frames.push(m); else box.push(m); });
      await new Promise((res, rej) => { lv.once('open', res); lv.once('error', rej); });
      const waitFor = async (pred, ms) => { for (let i = 0; i < ms / 100 && !pred(); i++) await sleep(100); return !!pred(); };
      const id1 = tA1 ? String(tA1.targetId).toUpperCase() : '';
      const ownersOk = await waitFor(() => box.some((m) => m.type === 'tab-owners' && m.owners && m.owners[id1] === 'agent'), 8000);
      ok(verdictOf(ownersOk), '③c the live view of conversation 1 lists its tabs (its first one is its agent\'s)');
      // lane browser-tabs-by-window (the owner, 2026-10-08 — two agents read as one window): the record says WHICH WINDOW each
      // tab is in (the keeper's Browser.getWindowForTarget, on this real Chrome) and the holders' windows in the view's words —
      // grouped by the PURE tabGroups: this view's window first, conversation 2's window next and named, no window number
      const byWin = await waitFor(() => box.some((m) => m.type === 'tab-owners' && m.windows && m.windows[id1] === winA && Array.isArray(m.leases) && m.leases.some((l) => l.word === 'other' && l.windowId === winB)), 8000);
      const rec8 = [...box].reverse().find((m) => m.type === 'tab-owners') || {}, tabs8 = ([...box].reverse().find((m) => m.type === 'tabs') || {}).tabs || [];
      const TBS8 = require('../src/browser-tabs.js');
      const g8 = TBS8.tabGroups({ tabs: tabs8.map((x) => ({ ...x, windowId: (rec8.windows || {})[String(x.targetId).toUpperCase()] })), leases: (rec8.leases || []).map((l) => ({ windowId: l.windowId, holder: { word: l.word, name: l.name || 'conversation 2' } })) });
      const idB = tWB ? String(tWB.targetId).toUpperCase() : '';
      const words8 = g8.groups.map((g) => `${g.label} ${g.tip} ${g.blankText}`).join(' | ');
      ok(gateOf(byWin) && gateOf(g8.grouped) && g8.groups[0].kind === 'own' && gateOf(g8.groups[0].targetIds.includes(id1)) && gateOf(g8.groups.some((g) => g.kind === 'holder' && (g.targetIds.includes(idB) || g.blanks.includes(idB)))) && gateOf((rec8.leases || []).some((l) => l.word === 'agent' && l.windowId === winA)) && !/\d{6,}/.test(words8),
        `③c BY WINDOW on the real binary: conversation 1's view is told every tab's window — its own first ("${g8.groups[0] && g8.groups[0].label}"), conversation 2's window next and named; ${tabs8.filter((x) => TBS8.BLANK_URL_RE.test(String(x.url || ''))).length} blank tab(s) in the browser, ${g8.blanks} folded`, JSON.stringify({ groups: g8.groups, leases: rec8.leases, windows: rec8.windows, winA, winB }).slice(0, 1200));
      lv.send(JSON.stringify({ type: 'watch-tab', targetId: id1 }));
      const watched = await waitFor(() => frames.some((f) => f.metadata && f.metadata.watched === id1), 6000);
      const g2 = await run(s1, ['get', 'title']);
      ok(gateOf(watched) && gateOf(/WORKA2/.test(titleOf(g2))) && verdictOf(box.some((m) => m.type === 'watching' && m.targetId === id1)), '③c U3 WATCHING: a chip click on its other tab moves THE VIEW there (its frames arrive) — the agent\'s current tab is untouched (still WORKA2)', { watched, g2: titleOf(g2), modes: box.filter((m) => m.type === 'watching').map((m) => m.mode || m.refused || 'null') });
      lv.send(JSON.stringify({ type: 'watch-tab', targetId: null }));
      await waitFor(() => box.some((m) => m.type === 'watching' && m.targetId === null), 3000);
      lv.send(JSON.stringify({ type: 'takeover' }));
      await waitFor(() => box.some((m) => m.type === 'mode-ack' && m.ok), 5000);
      lv.send(JSON.stringify({ type: 'tab-act', act: 'switch', targetId: id1, rid: 31 }));
      const sw = await waitFor(() => box.some((m) => m.type === 'tab-ack' && m.rid === 31), 15000);
      const swAck = box.find((m) => m.type === 'tab-ack' && m.rid === 31) || null;
      lv.send(JSON.stringify({ type: 'handback' }));
      await waitFor(() => box.filter((m) => m.type === 'mode-ack').length >= 2, 5000);
      const g3 = await run(s1, ['get', 'title']);
      ok(gateOf(sw) && gateOf(swAck) && gateOf(swAck.ok) && verdictOf(/WORKA$/.test(String(titleOf(g3)).trim())), '③c U3 DRIVING: the chip click is the REAL switch — after the handback the agent\'s current tab is the one the user picked (WORKA)', { swAck, g3: titleOf(g3) });
      // U0b: the page conversation 1 is on opens a popup — it lands in ITS window (Chrome's rule) and takes the show there
      const pu = VP.pageUrlOf(recW.cdpUrl, id1);
      await new Promise((res) => { const w = new WebSocket(pu); w.on('open', () => w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: `window.open(${JSON.stringify(PAGE('POPUP'))}, '_blank'); 1`, userGesture: true } }))); w.on('message', () => { try { w.close(); } catch { } res(); }); w.on('error', () => res()); setTimeout(res, 4000); });
      const mark = box.length;
      const bg = await waitFor(() => box.slice(mark).some((m) => m.type === 'tab-background' && m.targetId === id1), 9000);
      await sleep(1300);
      const polled = frames.filter((f) => f.metadata && f.metadata.polled === 'background').length;
      ok(gateOf(bg) && polled >= 1, `③c U0b: conversation 1's tab went BEHIND a popup in its window — it paints nothing; the live view SAYS so (tab-background) and polls its picture (${polled} captures)`, { bg, polled, last: box.slice(mark).map((m) => m.type).slice(-6) });
      lv.send(JSON.stringify({ type: 'takeover' }));
      await waitFor(() => box.filter((m) => m.type === 'mode-ack' && m.ok).length >= 3, 5000);
      lv.send(JSON.stringify({ type: 'tab-act', act: 'switch', targetId: id1, rid: 32 }));
      const fw = await waitFor(() => box.some((m) => m.type === 'tab-ack' && m.rid === 32), 15000);
      const fwAck = box.find((m) => m.type === 'tab-ack' && m.rid === 32) || null;
      const cleared = await waitFor(() => box.slice(mark).some((m) => m.type === 'tab-background' && m.targetId === null), 8000);
      ok(gateOf(fw) && gateOf(fwAck) && gateOf(fwAck.ok) && gateOf(fwAck.broughtForward) && verdictOf(cleared), '③c U0b: driving, a click on ITS chip brings it FORWARD (never a silent no-op) — it paints again and the notice clears', { fwAck, cleared });
      lv.send(JSON.stringify({ type: 'handback' }));
      await sleep(500);
      lv.close();
    }

    // ── ③d verify r2 T1 (lane browser-windows): THE THREE WORST OPENER STATES ON THE REAL BINARY + CHROME — a confirm()
    //    dialog open on conversation 1's current tab, its current tab closed while another of its tabs lives, and the user
    //    driving its window. The red cell each time: conversation 1's window count read off Chrome's own getWindowForTarget.
    {
      const own1 = async () => ((await VP.browserTargets(recW.cdpUrl)).targets || []).filter((t) => t.type === 'page' && /^WORKA/.test(t.title));
      const census1 = async () => WIN.windowCensus(await Promise.all((await own1()).map(async (t) => ({ holder: 'conv1', windowId: await VP.windowOf(recW.cdpUrl, t.targetId) }))));
      const curOf = async () => { const g = await run(s1, ['get', 'title']); const title = String(titleOf(g) || '').trim(); return (await own1()).find((t) => String(t.title).trim() === title) || null; };
      // (i) a confirm() blocks the current tab (the daemon auto-answers alerts only — browser-stuck): `tab new` still lands IN its window
      const c0 = await curOf();
      const dlgSock = c0 ? new WebSocket(VP.pageUrlOf(recW.cdpUrl, c0.targetId)) : null;
      if (dlgSock) { await new Promise((res) => { dlgSock.once('open', res); dlgSock.once('error', res); }); try { dlgSock.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'confirm("stay?")', userGesture: true } })); } catch { /* */ } await sleep(400); }
      const before = (await census1()).conv1 || { count: 0 };
      const nd = await run(s1, ['tab', 'new', PAGE('WORKA4')]);
      const afterD = (await census1()).conv1 || { count: 0 };
      try { dlgSock && dlgSock.send(JSON.stringify({ id: 2, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); } catch { /* */ } await sleep(200); try { dlgSock && dlgSock.close(); } catch { /* */ }
      ok(!!c0 && gateOf(nd.ok) && before.count === 1 && afterD.count === 1 && verdictOf((await own1()).some((t) => t.title === 'WORKA4')), `③d (i) a confirm() dialog open on conversation 1's current tab: its \`tab new\` still lands IN its one window (${before.count} → ${afterD.count}; never a second window, never refused)`, { c0: c0 && c0.title, nd: nd.err, afterD });
      // (ii) its current tab CLOSED (another of its tabs lives): the next root anchors the opener, the session re-binds to the new tab
      const c1 = await curOf();
      if (c1) await VP.closeTarget(recW.cdpUrl, c1.targetId);
      await sleep(300);
      const nc = await run(s1, ['tab', 'new', PAGE('WORKA5')]);
      const afterC = (await census1()).conv1 || { count: 0 };
      const g5 = await run(s1, ['get', 'title']);
      ok(!!c1 && gateOf(nc.ok) && afterC.count === 1 && verdictOf(/WORKA5/.test(titleOf(g5))), `③d (ii) conversation 1's current tab closed while its other tabs live: \`tab new\` lands IN the same window (${afterC.count}) and the session is bound to the new tab`, { c1: c1 && c1.title, nc: nc.err, g5: titleOf(g5), afterC });
      // (iii) the user drives its window: `tab new` is refused browser_paused BEFORE any create — no window, no tab appears
      const lv2 = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=sess-1&profile=${work.id}`);
      const box2 = []; lv2.on('message', (d) => { let m = null; try { m = JSON.parse(String(d)); } catch { return; } if (m.type !== 'frame') box2.push(m); });
      await new Promise((res, rej) => { lv2.once('open', res); lv2.once('error', rej); });
      lv2.send(JSON.stringify({ type: 'takeover' }));
      for (let i = 0; i < 50 && !box2.some((m) => m.type === 'mode-ack' && m.ok); i++) await sleep(100);
      const pagesBefore = (await own1()).length;
      const nt = await run(s1, ['tab', 'new', PAGE('WORKA6')]);
      const afterT = (await census1()).conv1 || { count: 0 };
      lv2.send(JSON.stringify({ type: 'handback' })); await sleep(400); lv2.close();
      ok(!nt.ok && gateOf(/browser_paused/.test(String(nt.err || nt.out || ''))) && afterT.count === 1 && (await own1()).length === pagesBefore, `③d (iii) the user drives conversation 1's window: its \`tab new\` is refused browser_paused before any create — ${afterT.count} window, ${pagesBefore} page(s) unchanged`, { nt: String(nt.err || nt.out || '').slice(0, 200), afterT });
      // (iv) verify r3 T2 ① — THE RACE on the real binary: EVERY tab of conversation 1 holds a confirm() (the opener rule fails on
      //      all of them ⇒ rung 2: the window-state cycle + activate + create, serialized) while conversation 2's daemon activates
      //      ITS window in a loop (`tab <id>` switches — the realistic racer): conversation 1's tab lands IN its window, none of
      //      its tabs sits in conversation 2's window afterwards, the leaks (if any) are counted, and the act returns within the
      //      probe's budget (4 anchors × 400 ms + rung 2; never the 10 s of r2's ladder)
      const holdAll = []; for (const t of await own1()) { const ws = new WebSocket(VP.pageUrlOf(recW.cdpUrl, t.targetId)); await new Promise((res) => { ws.once('open', res); ws.once('error', res); }); try { ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'confirm("race?")', userGesture: true } })); } catch { /* */ } holdAll.push(ws); }
      await sleep(400);
      // verify r4 ③: conversation 2 holds TWO tabs and its FIRST (not its last) is the one its daemon keeps in front — a stray of
      // conversation 1 closing in its window would have left its LAST tab in front (Chrome's rule, measured 30/30 per mode)
      await run(s2, ['tab', 'new', PAGE('WORKB-second'), '--json']);
      const l2 = await run(s2, ['tab', 'list', '--json']); let id2 = null, id2Last = null; try { const o = JSON.parse(lastLine(l2)); id2 = (o.data.tabs[0] || {}).targetId || null; id2Last = (o.data.tabs[o.data.tabs.length - 1] || {}).targetId || null; } catch { /* */ }
      const leaks0 = k.list().windowLeaks.count; const t0 = Date.now();
      let stop = false; const racer = (async () => { let n = 0; while (!stop && n < 40) { if (id2) await run(s2, ['tab', id2]); else await sleep(50); n++; } return n; })();
      const nr = await run(s1, ['tab', 'new', PAGE('WORKA7'), '--json']); const raceMs = Date.now() - t0; stop = true; const switches = await racer;
      for (const ws of holdAll) { try { ws.send(JSON.stringify({ id: 2, method: 'Page.handleJavaScriptDialog', params: { accept: true } })); } catch { /* */ } } await sleep(300); for (const ws of holdAll) { try { ws.close(); } catch { /* */ } }
      const afterR = (await census1()).conv1 || { count: 0 };
      const pgR = ((await VP.browserTargets(recW.cdpUrl)).targets || []).filter((t) => t.type === 'page');
      const inB = (await Promise.all(pgR.filter((t) => /^WORKA/.test(t.title)).map(async (t) => (await VP.windowOf(recW.cdpUrl, t.targetId)) === winB))).filter(Boolean).length;
      const leaks = k.list().windowLeaks.count - leaks0;
      const rung = (() => { try { return JSON.parse(lastLine(nr)).data.opened.rung; } catch { return null; } })();
      ok(gateOf(nr.ok) && afterR.count === 1 && inB === 0 && gateOf(pgR.some((t) => t.title === 'WORKA7')) && raceMs < 8000 && rung === 'activate', `③d (iv) verify r3 THE RACE: every tab of conversation 1 held a confirm() while conversation 2 switched its tabs ${switches}× — conversation 1's \`tab new\` landed IN its one window (${afterR.count}; rung ${rung || '(unsaid)'}), none of its tabs in conversation 2's window, ${leaks} leak(s) counted, in ${raceMs} ms (the probe: never r2's 10 s)`, { nr: nr.err.slice(0, 300), out: nr.out.slice(0, 200), afterR, inB, leaks, raceMs });
      ok(gateOf(k.list().windowLeaks) && typeof k.list().windowLeaks.count === 'number', '③d (iv) the digest carries the leak counter (windowLeaks.count)');
      // verify r4 ③ (the other holder's foreground): after the race conversation 2's FIRST tab is still its visible one (a background create never takes another window's foreground; a foreground stray's close would have moved it to the last tab)
      { const vis = async (tid) => { if (!tid) return null; const ws = new WebSocket(VP.pageUrlOf(recW.cdpUrl, tid)); await new Promise((res) => { ws.once('open', res); ws.once('error', res); }); const v = await new Promise((res) => { const t = setTimeout(() => res(null), 2500); ws.on('message', (d) => { try { const m = JSON.parse(String(d)); if (m.id === 1) { clearTimeout(t); res(m.result && m.result.result ? m.result.result.value : null); } } catch { /* */ } }); try { ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: 'document.visibilityState', returnByValue: true } })); } catch { clearTimeout(t); res(null); } }); try { ws.close(); } catch { /* */ } return v; };
        const vFirst = await vis(id2), vLast = id2Last && id2Last !== id2 ? await vis(id2Last) : null;
        ok(gateOf(id2) && gateOf(id2Last) && id2 !== id2Last && vFirst === 'visible' && vLast === 'hidden', `③d (iv) verify r4 ③: conversation 2's foreground tab after the race is still its FIRST tab (visible: ${vFirst}; its last: ${vLast}) — nothing of conversation 1's moved it`, { id2, id2Last, vFirst, vLast }); }
    }

    // ── ③b VERIFY S5 (2026-09-26): the user drives from conversation 2's live view when "Only First chat" takes work from
    //    conversation 2 ⇒ that view ENDS (typed), a takeover from conversation 2 is refused no_lease, conversation 1 is free
    //    (before: the view stayed open, took over again, and conversation 1 was refused browser_busy "the user drives it
    //    from Second chat" on a profile the user had just kept to conversation 1)
    conv[KA].turn = 'running';
    const ws3 = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=sess-2&profile=${work.id}`);
    const inbox3 = [];
    ws3.on('message', (d) => { try { inbox3.push(JSON.parse(String(d))); } catch { inbox3.push({ type: '(frame)' }); } });
    await new Promise((res, rej) => { ws3.once('open', res); ws3.once('error', rej); });
    for (let i = 0; i < 50 && !inbox3.some((m) => m.type === 'hello'); i++) await sleep(100);
    ws3.send(JSON.stringify({ type: 'takeover' }));
    for (let i = 0; i < 50 && !inbox3.some((m) => m.type === 'mode-ack'); i++) await sleep(100);
    const b1 = await run(s1, ['get', 'title']);
    ok(gateOf(b1.ok) && verdictOf(/WORKA/.test(titleOf(b1))), '③b setup: the user drives conversation 2\'s window from its live view — conversation 1 runs on in its own window (lane browser-windows)', b1.err);
    const mark3 = inbox3.length;
    await sleep(5);
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { use: { mode: 'only', who: [{ kind: 'session', key: KA }] }, base: (await j('GET', `/api/browser/profiles/${work.id}/use`)).json.base });
    for (let i = 0; i < 30 && ws3.readyState === 1; i++) await sleep(100);
    const ended3 = inbox3.slice(mark3).find((m) => m.type === 'status' && m.state === 'ended');
    ok(r.status === 200 && gateOf(r.json.detached.some((d) => d.browserKey === KB)) && !!ended3 && ws3.readyState !== 1 && !inbox3.slice(mark3).some((m) => m.type === '(frame)'), `③b "Only First chat" while the user drives from conversation 2\'s view: the view ENDS with a typed status ("${ended3 && ended3.error}"), no stale picture`, { ended3, state: ws3.readyState });
    const b2 = await run(s1, ['get', 'title']);
    ok(gateOf(b2.ok) && gateOf(/WORKA/.test(titleOf(b2))) && chromesOn(work.dir) === 1, '③b conversation 1 acts at once — the takeover through conversation 2 ended with its lease', b2.err);
    const t3 = k.takeover({ browserKey: KB, profileId: work.id, viewerId: 99, sessionId: 'sess-2' });
    ok(!t3.ok && t3.code === 'no_lease' && gateOf(/Session properties/.test(t3.error)) && !CMDLINE_RE.test(t3.error), '③b a takeover of work by conversation 2 (no lease) is refused no_lease, naming the button — never a pause of conversation 1', t3);
    try { ws3.close(); } catch { /* closed */ }
    conv[KA].turn = 'idle';
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { use: { mode: 'all' }, base: (await j('GET', `/api/browser/profiles/${work.id}/use`)).json.base });
    r = await j('POST', '/api/browser/pin', { sessionId: 'sess-2', profile: 'work' }); // the ④ leg below starts from a pinned conversation 2 on work (its pin re-made after this narrowing)
    let re2 = await run(s2, ['get', 'title']);
    if (/\[profile_changed\]/.test(re2.err)) re2 = await run(s2, ['get', 'title']);
    ok(gateOf(re2.ok) && verdictOf(k.leasesOn(work.id).some((l) => l.browserKey === KB)), '③b conversation 2 is back on work through its (re-made) pin for the legs below', re2.err);

    // ── ④ "Who can use it" is a LIST: [Task Group G, First chat] ──
    /** Chrome's OWN page targets (its CDP /json/list, the keeper's browser) — the tab census. */
    const pagesOf = async () => { const o = await k.leaseCliOpts(work.id, KA); const u = o && o.extraEnv && o.extraEnv.AGENT_BROWSER_CDP; const m = u && /^wss?:\/\/([^/]+)\//.exec(u); if (!m) return null; try { return (await (await fetch(`http://${m[1]}/json/list`)).json()).filter((t) => t.type === 'page').map((t) => t.title || t.url); } catch { return null; } };
    groupsOf.set(KB, ['T-G']);
    await sleep(5);
    let u0 = (await j('GET', `/api/browser/profiles/${work.id}/use`)).json;
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { use: { mode: 'only', who: [{ kind: 'task', id: 'T-G' }, { kind: 'session', session: 'sess-1' }] }, base: u0.base });
    ok(r.status === 200 && r.json.profile.scope === 'only' && !r.json.detached.some((d) => d.browserKey === KB) && chromesOn(work.dir) === 1, '④ "Only these: Task Group G, First chat": conversation 2 (in G) KEEPS its tab, conversation 1 keeps browsing — one Chrome', r.json);
    let n2 = await run(s2, ['open', PAGE('WORKB2')]);
    const tB2 = await run(s2, ['get', 'title']);
    ok(gateOf(n2.ok) && gateOf(/WORKB2/.test(titleOf(tB2))) && chromesOn(work.dir) === 1 && !k.ephemeralFor(KB), `④ conversation 2 opens work THROUGH ITS TASK GROUP ("${titleOf(tB2)}" in its own tab, one Chrome)`, { n2, tB2 });
    // conversation 3 — in no group on the list — is refused by the list sentence and the CLI's way-out line
    r = await j('POST', '/api/browser/pin', { sessionId: 'sess-3', profile: 'work' }); // the USER's pick of work for 3 ADDS it — so first the agent asks ITSELF
    ok(r.status === 200 && gateOf(r.json.added) && r.json.added.label === 'work', '④ (the user\'s pick of work for conversation 3 writes the list — the answer says `added`)', r.json);
    r = await j('POST', '/api/browser/pin', { sessionId: 'sess-3', profile: null }); // unpinned again; take 3 back OUT of the list for the refusal leg
    u0 = (await j('GET', `/api/browser/profiles/${work.id}/use`)).json;
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { use: { mode: 'only', who: [{ kind: 'task', id: 'T-G' }, { kind: 'session', key: KA }] }, base: u0.base });
    const n3 = await run(s3, ['use', 'work']);
    ok(!n3.ok && gateOf(/\[not_owner\]/.test(n3.err)) && gateOf(/kept to some of the user's conversations and Task Groups/.test(n3.err)) && gateOf(/way out: ask the user to add this conversation under "Who can use it" in the Agent browser panel \(Change…\), or to pick "All agents" there/.test(n3.err)) && !CMDLINE_RE.test(n3.err) && !k.ephemeralFor(KC), '④ conversation 3 `use work` ⇒ not_owner with the LIST sentence and the CLI\'s way-out line (no command line, no temporary browser)', n3.err);
    // the five `used by:` forms, as each conversation's `profiles` prints them
    await j('POST', '/api/browser/profiles', { label: 'shop' }); // everyone's
    const pr1 = await run(s1, ['profiles']), pr2 = await run(s2, ['profiles']), pr3 = await run(s3, ['profiles']);
    unreadable.add(KC); const pr3u = await run(s3, ['profiles']); unreadable.delete(KC);
    const workLine = (x) => (x.out.split('\n').find((l) => / work {2}\(/.test(l)) || '');
    const shopLine = (x) => (x.out.split('\n').find((l) => / shop {2}\(/.test(l)) || '');
    ok(gateOf(/used by: all your conversations/.test(shopLine(pr1))) && gateOf(/used by: chosen conversations — yours included  /.test(workLine(pr1) + '  ')) && gateOf(/used by: chosen conversations — yours included \(through its Task Group\)/.test(workLine(pr2))) && gateOf(/used by: chosen conversations — not yours \(the user can add this conversation under "Who can use it" in the Agent browser panel\)/.test(workLine(pr3))) && gateOf(/used by: chosen conversations — unknown for yours right now \(the Task Group list could not be read\)/.test(workLine(pr3u))) && ![pr1, pr2, pr3, pr3u].some((x) => /bk-[0-9a-f]{8}/.test(x.out)), '④ `profiles` prints the five `used by:` forms (all / yours / through its Task Group / not yours / unknown) — and never a conversation key', { s: shopLine(pr1), a: workLine(pr1), b: workLine(pr2), c: workLine(pr3), u: workLine(pr3u) });
    // the user adds conversation 3 (the UI's attach writes the list) ⇒ admitted
    r = await j('POST', '/api/browser/attach', { sessionId: 'sess-3', profile: 'work' });
    const n3b = await run(s3, ['open', PAGE('WORKC')]);
    ok(r.status === 200 && gateOf(r.json.added) && gateOf(n3b.ok) && chromesOn(work.dir) === 1, '④ the user adds conversation 3 (the UI\'s attach ADDS it to the list) ⇒ it browses in work, still one Chrome', { r: r.json, n3b });
    // unbind conversation 2 from G ⇒ its next command refused AND its tab gone
    const before = await pagesOf();
    groupsOf.set(KB, []);
    const n2b = await run(s2, ['get', 'title']);
    let after = null;
    for (let i = 0; i < 40; i++) { after = await pagesOf(); if (after && !after.some((x) => /WORKB2/.test(x))) break; await sleep(250); }
    ok(!n2b.ok && gateOf(/\[not_owner\]/.test(n2b.err)) && gateOf(/Your tab in its browser was closed/.test(n2b.err)) && !k.leasesOn(work.id).some((l) => l.browserKey === KB) && gateOf(before) && gateOf(before.some((x) => /WORKB2/.test(x))) && gateOf(after) && !after.some((x) => /WORKB2/.test(x)) && gateOf(after.some((x) => /WORKA/.test(x))) && chromesOn(work.dir) === 1, `④ conversation 2 unbound from G: its next command refused AND its tab gone (Chrome's pages: ${J(before)} → ${J(after)}), the others keep theirs, one Chrome`, { err: n2b.err, before, after });
    u0 = (await j('GET', `/api/browser/profiles/${work.id}/use`)).json;
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { use: { mode: 'all' }, base: u0.base });
    await j('POST', '/api/browser/detach', { sessionId: 'sess-3', profile: 'work' });
    let n2c = await run(s2, ['get', 'title']);
    if (/\[profile_changed\]/.test(n2c.err)) n2c = await run(s2, ['get', 'title']);
    ok(r.status === 200 && verdictOf(n2c.ok), '④ "All my conversations" again — conversation 2 browses through its pin (the legs below)', n2c);

    // ── ⑤ Rename; Delete… with two pins ──
    r = await j('PATCH', `/api/browser/profiles/${work.id}`, { label: 'Work (acme)' });
    const pl = await run(s1, ['profiles']);
    ok(r.status === 200 && gateOf(/Work \(acme\)/.test(pl.out)) && verdictOf(/used by: all your conversations/.test(pl.out)), '⑤ Rename: the new name is what every conversation lists ("used by: all your conversations")', pl.out);
    r = await j('POST', '/api/browser/pin', { sessionId: 'sess-3', profile: work.id });
    const hk = await j('GET', '/api/browser/housekeeping');
    const row = hk.json && (hk.json.profiles || []).find((x) => x.id === work.id);
    const TV = await import(path.join(REPO, 'src/lib/browser-trace-view.js'));
    const users = row ? TV.usersOf(row) : [];
    ok(gateOf(row) && users.length === 3 && users.filter((u) => u.pinned).length === 2, `⑤ the Delete… warning counts who uses it: ${users.length} conversations, ${users.filter((u) => u.pinned).length} of them pinned to it`, row && row.usedBy);
    const dir = work.dir;
    r = await j('POST', `/api/browser/profiles/${work.id}/forget`, { release: true, unpin: true });
    await sleep(500);
    ok(r.status === 200 && r.json.unpinned === 2 && r.json.stopped === true && !k.pinFor(KB) && !k.pinFor(KC) && s2._browserProfileId === null && s3._browserProfileId === null && !k.profile(work.id) && !fs.existsSync(dir) && gateOf(fs.existsSync(r.json.to)) && chromesOn(dir) === 0 && chromesOn(r.json.to) === 0, '⑤ Delete… with two pins: both pins cleared, every lease detached, the Chrome stopped (none left on the directory), the directory set aside (kept until Delete permanently)', r.json);
    const after2 = await run(s2, ['get', 'title']);
    ok(!/SingletonLock/.test(after2.out + after2.err), '⑤ conversation 2 goes back to a temporary browser of its own (no dangling pin, no lock)', after2);

    // ── ⑥ the migration `2026-09-browser-profiles-who-list` over a PRE-LIST registry (a folded pin) ──
    const R2 = path.join(ROOT, 'inst2'), D2 = path.join(R2, 'data'); fs.mkdirSync(D2, { recursive: true });
    const bankDir = path.join(KH, '.agent-browser', 'vs-bp-0000d0b1'); fs.mkdirSync(bankDir, { recursive: true, mode: 0o700 });
    (landedU5b(), fs).writeFileSync(path.join(D2, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: 'bp-0000d0b1', label: 'bank', dir: bankDir, provider: 'chromium', owner: { kind: 'session', id: KA }, sharing: 'owner', createdAt: 1, lastUsedAt: 0, record: false, legacy: false, scopeAt: 100 }], leases: [], browsers: {}, pins: { [KB]: { profileId: 'bp-0000d0b1', origin: 'chosen', at: 200, by: 'user' } } }), { mode: 0o600 });
    const k0 = K.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: D2, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: kenv }), facts, log: quiet, install: false });
    keepers.add(k0);
    let e0 = null; try { await k0.attach({ profileId: 'bp-0000d0b1', browserKey: KB, sessionId: 'sess-2', by: 'pin' }); } catch (e) { e0 = e; }
    holdNow();   // B-1279: whatever the refused attach might have started, held while it lives
    k0.shutdown();
    ok(gateOf(e0) && e0.code === 'not_owner' && chromesOn(bankDir) === 0, '⑥ CONTROL: before the fold, conversation 2\'s pin on the pre-list "bank" (yesterday\'s authorization) opens nothing — a pin never authorizes now (not_owner), nothing starts', e0 && e0.message);
    const { runMigrations } = require('../src/migration-runner.js');
    const mm = require('../src/server/migrations.js').create({ rootDir: R2, homeDir: KH, serverNotice: () => { } });
    // int347: the boot's ORDER — the who-list fold (2026-09), then lane grants-unify's carry of every who-list into THE grants
    // store (2026-10, .346) that the keeper's admission reads; the fold alone reaches no reader any more
    const ran = runMigrations({ ledgerPath: path.join(D2, 'migrations.json'), migrations: mm.MIGRATIONS.filter((x) => x.id === '2026-09-browser-profiles-who-list' || x.id === '2026-10-grants-unify'), log: () => { }, warn: () => { } });
    const res = ran[0];
    const k2 = K.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: D2, homeDir: KH, env: () => kenv, serverSetting: () => undefined, liveKeys: () => live, runtime: F.createBrowserRuntime({ env: kenv }), facts, log: quiet, install: false });
    keepers.add(k2);
    let a2 = null, e2 = null; try { a2 = await k2.attach({ profileId: 'bp-0000d0b1', browserKey: KB, sessionId: 'sess-2', by: 'pin' }); } catch (e) { e2 = e; }
    holdNow();   // B-1279: bank's daemon and Chrome, held while they live (k2.stop below ends them by the keeper's own road)
    ok(gateOf(res) && res.status === 'ran' && res.report.migrated.length === 1 && res.report.migrated[0].folded.join() === KB && !e2 && gateOf(a2) && B.whoMayUse(k2.profile('bp-0000d0b1')).who.map((w) => w.id).join() === [KA, KB].join() && chromesOn(bankDir) === 1, '⑥ the migration folds conversation 2\'s pin into bank\'s LIST: it opens it — ONE real Chrome on its directory', e2 ? e2.message : res && res.report);
    const gRows = require('../src/server/grants-store.js').forDir(D2).rowsFor('browser-profile', 'bp-0000d0b1');
    ok(ran.length === 2 && gateOf(ran[1]) && ran[1].status === 'ran' && gRows.length === 1 && gRows[0].to.map((e) => e.key).join() === [KA, KB].join(), '⑥ …the fold reached the reader: the 2026-10-grants-unify carry wrote ONE browser-profile row in the grants store naming both conversations (a key no binding names stands for its conversation)', { ran: ran.map((x) => x && x.status), gRows });
    await boundedStop(k2.stop('bp-0000d0b1'), 'the second keeper\'s stop of bank');   // B-1279 (主开发 r8537 F3): the suite's own bound, said
    k2.shutdown();

    // ── ⑦ B-f7ab THE LATE KEY on the real binary: a session created WITHOUT a key (the pre-feature spawn, simulated by
    //    stripping its key, its pairs, its generated config and its record's key after create) runs the shipped CLI from
    //    a shell that carries NO browser pairs — its first command gets it a key (the note says so), browses, and the
    //    live view + the fact name the browser; the binding names THAT conversation; a second command mints nothing ──
    {
      const BK = require('../src/server/browser-key.js');
      const BB = require('../src/server/browser-bindings.js');
      const BF = require('../src/browser-fact.js');
      const K4 = 'bk-0000d004', CONV4 = 'c0f7ab00-late-4000-8000-00000000d004';
      const s4 = await mkSession(K4, 'Late chat', 4);
      s4.claudeSessionId = CONV4; s4.sockName = 'cw-late'; s4.cwd = CWD;
      const metas = new Map([['cw-late', { webuiSessionId: 'sess-4', name: 'Late chat', cwd: CWD, claudeSessionId: CONV4 }]]);
      delete s4._browserKey; delete s4._browserVariant; delete s4._browserEnv; // what a session spawned before the feature carries
      fs.rmSync(be.configPathFor(K4), { force: true });
      active.set('sess-4', s4);
      const store = BB.create({ dataDir: DATA, log: quiet });
      const persist = (session, patch) => { const meta = { ...(metas.get(session.sockName) || {}), ...patch }; metas.set(session.sockName, meta); if (meta.browserKey) { const sid = store.bindableIdOf(meta); if (sid) store.record(sid, meta.browserKey); } };
      const eng = BK.create({ browserEnv: () => be, keeper: () => k, activeSessions: active, readMeta: (x) => metas.get(x.sockName) || null, persistMeta: persist, log: quiet });
      R.setup({ keeper: k, activeSessions: active, browserEnv: () => be, adoptRoots: { homeDir: KH, dataDir: DATA }, notice: (sid, s, nn) => notices.push({ sid, n: nn }), persistPin: () => { }, tasksForSession: () => [], ensureBrowserKey: (x, o) => eng.ensureBrowserKey(x, o) });
      ok(!s4._browserKey && !fs.existsSync(be.configPathFor(K4)) && BF.browserFactWords(eng.keylessFactOf(s4)).line === 'no browser yet', '⑦ setup: a live session with no key, no pairs, no config — its fact says "no browser yet"');
      // the shell of a pre-feature session: no AGENT_BROWSER_* pair at all (never the spawn pairs `cli()` would add)
      const bare = (args) => new Promise((resolve) => execFile(process.execPath, ['--require', pw, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env: { ...kenv, VIBESPACE_API: API, VIBESPACE_SESSION_TOKEN: s4.agentToken, VIBESPACE_SESSION_CWD: CWD }, cwd: CWD, encoding: 'utf8', timeout: 90000 }, (err, so, se) => resolve({ ok: !err, code: err ? err.code : 0, out: String(so || ''), err: String(se || '') })));
      const o1 = await bare(['open', PAGE('LATE')]);
      holdNow();
      const late = s4._browserKey;
      const t1 = await bare(['get', 'title']);
      holdNow();
      ok(gateOf(o1.ok) && gateOf(B.isBrowserKey(late)) && late !== K4 && gateOf(/\[browser_key_minted\]/.test(o1.err)) && gateOf(/nothing needs restarting/.test(o1.err)) && gateOf(t1.ok) && gateOf(/LATE/.test(titleOf(t1))) && !/\[browser_key_minted\]/.test(t1.err),
        `⑦ \`vibespace-browser open <local url>\` from the pre-feature shell SUCCEEDS: the first command minted ${late} (said once: [browser_key_minted]), the page is "${titleOf(t1)}"; the second command minted nothing`, { o1, t1 });
      ok(BB.create({ dataDir: DATA }).lookup(CONV4) === late && metas.get('cw-late').browserKeyFor === CONV4 && s4._browserVariant === 'D' && gateOf(fs.existsSync(be.configPathFor(late))) && verdictOf(k.ephemeralFor(late)),
        '⑦ bindings.json names THAT conversation → the key; rung D\'s config is written; the keeper manages the conversation\'s own browser');
      const f4 = k.factFor(BF.sessionFactsOf(s4));
      const w4 = BF.browserFactWords(f4);
      ok(gateOf(f4) && f4.key === late && gateOf(f4.live) && w4.line === 'no profile (temporary browser)' && f4.using.state === 'running', `⑦ the fact (the card / status-bar chip) names the browser: "Agent browser · ${w4.line}" — ${w4.state}, live`, JSON.stringify(f4));
      const ws4 = new WebSocket(`ws://127.0.0.1:${PORT}${S.STREAM_PATH}?session=sess-4`);
      const in4 = [];
      ws4.on('message', (d) => { try { in4.push(JSON.parse(String(d))); } catch { in4.push({ type: '(frame)' }); } });
      await new Promise((res, rej) => { ws4.once('open', res); ws4.once('error', rej); });
      for (let i = 0; i < 80 && !in4.some((m) => m.type === 'hello'); i++) await sleep(100);
      const h4 = in4.find((m) => m.type === 'hello');
      try { ws4.close(); } catch { /* closed */ }
      ok(gateOf(h4) && gateOf(h4.target) && h4.target.kind === 'ephemeral' && h4.target.ns === B.sessionNameFor(late), '⑦ the live view of that session answers (the real bridge): its target is the conversation\'s own browser under the late key', h4);
      R.setup({ keeper: k, activeSessions: active, browserEnv: () => be, adoptRoots: { homeDir: KH, dataDir: DATA }, notice: (sid, s, nn) => notices.push({ sid, n: nn }), persistPin: () => { }, tasksForSession: () => [] });
    }
    // ── ⑨ lane browser-resume (§3.9, the owner's ruling 1 — "state survives the process"), MEASURED on the real binary +
    //    Chrome: a conversation's own (rung D) browser runs on its KEPT directory, a persistent cookie set in it is sent
    //    again after the browser was STOPPED (the turn-idle release) and a NEW Chrome started by the next command — and the
    //    CONTROL: the same steps with keeping OFF (the pre-lane rung D, the binary's throw-away directory) lose it ──
    {
      const cookieRun = async (bk, n, name, beX) => {
        const e = await beX.envFor({ browserKey: bk, integrationOn: true, remote: false, cwd: CWD });
        const sx = { agentToken: 'vsst_' + String(n).repeat(24), _browserKey: bk, _browserVariant: e.variant, _browserEnv: e.pairs.slice(), name, webuiName: name, mode: 'chat', createdAt: Date.now() };
        active.set('sess-' + n, sx); live.add(bk); conv[bk] = { turn: 'idle', name };
        const set = await run(sx, ['open', `${API}/cookie/set?v=${n}`]);
        const before = await run(sx, ['open', `${API}/cookie/get`]);
        const t0 = await run(sx, ['get', 'title']);
        const e0 = k.ephemeralFor(bk);
        const dir0 = e0 && e0.dir;
        const pid0 = e0 && e0.pid;
        if (e0) await boundedStop(k.stop(e0.profileId, { why: 'turn-idle' }), `the keeper's turn-idle stop of ${e0.profileId}`);
        const stopped = !(k.ephemeralFor(bk) || {}).live && (!dir0 || chromesOn(dir0) === 0);
        const sizeOf = (d) => { let n = 0; const walk = (x) => { let st; try { st = fs.lstatSync(x); } catch { return; } if (st.isDirectory()) { for (const c of fs.readdirSync(x)) walk(path.join(x, c)); } else n += st.size; }; if (d) walk(d); return n; };
        const bytes0 = sizeOf(dir0);
        const after = await run(sx, ['open', `${API}/cookie/get`]);
        const t1 = await run(sx, ['get', 'title']);
        const e1 = k.ephemeralFor(bk);
        const out = { bytes0, set: set.ok, before: before.ok, t0: titleOf(t0), stopped, pid0, pid1: e1 && e1.pid, dir0, dir1: e1 && e1.dir, after: after.ok, t1: titleOf(t1), config: (() => { try { return JSON.parse(fs.readFileSync(beX.configPathFor(bk), 'utf8')).profile || null; } catch { return null; } })() };
        if (e1) await boundedStop(k.stop(e1.profileId, { why: 'user' }), `the keeper's stop of ${e1.profileId}`);
        active.delete('sess-' + n); live.delete(bk);
        return out;
      };
      const K5 = 'bk-0000d005', K6 = 'bk-0000d006';
      const kept5 = await cookieRun(K5, 5, 'Kept chat', be);
      ok(kept5.config === be.scratchDirFor(K5) && kept5.dir0 === be.scratchDirFor(K5) && gateOf(kept5.set) && gateOf(/kept=yes-5/.test(kept5.t0)) && gateOf(kept5.stopped) && gateOf(kept5.pid1) && kept5.pid1 !== kept5.pid0 && verdictOf(/kept=yes-5/.test(kept5.t1)),
        `⑨ lane browser-resume: the conversation's own browser runs on data/browser-profiles/${K5}; its cookie ("${kept5.t0}") is sent again by a NEW browser (daemon ${kept5.pid0} → ${kept5.pid1}) after the turn-idle stop: "${kept5.t1}" — its logins survived the process (its kept directory after two pages: ${(kept5.bytes0 / 1048576).toFixed(1)} MB)`, kept5);
      const beOff = BE.create({ ...socketPlaces(), dataDir: DATA, homeDir: KH, serverNotice: null, telemetry: null, log: { warn() { }, log() { } }, env: { XDG_RUNTIME_DIR: KXD }, keepOn: () => false });
      const off6 = await cookieRun(K6, 6, 'Unkept chat', beOff);
      ok(off6.config === null && gateOf(off6.set) && gateOf(/kept=yes-6/.test(off6.t0)) && gateOf(off6.stopped) && verdictOf(/cookies:none/.test(off6.t1)),
        `⑨ CONTROL: keeping OFF (the pre-lane rung D — the binary's throw-away directory) — the same steps lose the cookie ("${off6.t0}" → "${off6.t1}"): the leg above can go red`, off6);
    }
    // ── ⑩ lane profile-lock-roll (2026-10-01, userW's pod roll): a lock under this machine's PREVIOUS name is taken over
    //    and the first command after it rebinds to the relaunched Chrome's only tab ([tab_rebound], never tab_gone); a lock
    //    naming a hostname this keeper never launched on is refused by name through the shipped CLI — nothing removed
    {
      const os = require('os');
      const HOST = os.hostname();
      const OLD = 'vibespace-pod-a-5d6f7c8b9a-x1y2z', STRANGER = 'some-other-machine';
      const KR = 'bk-0000d00a';
      const sR = await mkSession(KR, 'Roll chat', 8); active.set('sess-8', sR); live.add(KR); conv[KR] = { turn: 'idle', name: 'Roll chat' };
      const singletons = (dir) => ['SingletonLock', 'SingletonSocket', 'SingletonCookie'].filter((n) => { try { fs.lstatSync(path.join(dir, n)); return true; } catch { return false; } });
      const readLock = (dir) => { try { return fs.readlinkSync(path.join(dir, 'SingletonLock')); } catch { return null; } };
      /** The pod died: the daemon AND every Chrome process on the directory, SIGKILLed (no stop() ran) — then waited out. */
      /** The pod died: what the keeper's OWN record names for the profile — its daemon, its browser — and their children read now, each
       *  SIGKILLed by its identity (no stop() ran) — then waited out. B-1279 (主开发 r8537 F1): never a choice by a walk over the table */
      const killBrowser = async (prof) => {
        holdNow(); const rec = k._reg().browsers[prof.id], h = createHeld({ say: () => { } }), from = `the keeper's record of ${prof.id}`;
        for (const x of [rec, rec && rec.browser]) { if (!x || !(Number(x.pid) > 1) || x.starttime == null) continue; const id = { pid: Number(x.pid), starttime: String(x.starttime) }; if (sameProcess(id)) { h.add(id, 'the pod', from); h.addTree(id, 'the pod', from); } }
        const ids = [...h.ids.values()]; for (const id of ids) endId(id, 'SIGKILL');
        for (let i = 0; i < 50 && ids.some((id) => sameProcess(id)); i++) await sleep(100);
        return ids.map((x) => x.pid);
      };
      /** The lock Chrome left (`<host>-<pid>`), re-spelled under another hostname with the same pid. */
      const relock = (dir, host) => { const l = readLock(dir); if (!l) throw new Error('no SingletonLock left on ' + dir); const pid = l.slice(l.lastIndexOf('-') + 1); fs.unlinkSync(path.join(dir, 'SingletonLock')); fs.symlinkSync(`${host}-${pid}`, path.join(dir, 'SingletonLock')); return { was: l, now: `${host}-${pid}` }; };
      let c = await run(sR, ['new', 'roll']);
      const roll = k.profileByRef('roll');
      c = await run(sR, ['use', 'roll']);
      c = await run(sR, ['open', PAGE('ROLL1')]);
      const t1 = await run(sR, ['get', 'title']);
      const rec1 = k._reg().browsers[roll.id];
      ok(gateOf(c.ok) && gateOf(/ROLL1/.test(titleOf(t1))) && chromesOn(roll.dir) === 1 && rec1.host === HOST && (rec1.hosts || []).join() === HOST && singletons(roll.dir).length === 3, `⑩ conversation 8 browses in roll ("${titleOf(t1)}"); the record names this machine (${HOST}); Chrome left its three Singleton symlinks`, { host: rec1.host, hosts: rec1.hosts, singletons: singletons(roll.dir), c, t1 });
      // THE ROLL: the pod died (daemon + Chrome killed, no stop() ran); the lock names the previous pod and the registry says
      // the last launch was there (as the file the old pod wrote would)
      await killBrowser(roll);
      const rl = relock(roll.dir, OLD);
      const recR = k._reg().browsers[roll.id]; recR.host = OLD; recR.hosts = [OLD];
      const t2 = await run(sR, ['get', 'title']);
      const lockNow = readLock(roll.dir);
      ok(gateOf(t2.ok) && !/tab_gone|profile_locked/.test(t2.out + t2.err) && gateOf(/\[tab_rebound\]/.test(t2.err)) && gateOf(/previous run is gone/.test(t2.err)) && chromesOn(roll.dir) === 1 && gateOf(lockNow) && gateOf(lockNow.startsWith(HOST + '-')) && k._reg().browsers[roll.id].hosts.join() === OLD + ',' + HOST && gateOf(k.profile(roll.id).renamedFrom) && k.profile(roll.id).renamedFrom.host === OLD,
        `⑩ THE ROLL on the real binary: the lock named the previous pod (${rl.now}) — taken over, ONE new Chrome on the directory (its lock now ${lockNow}), the first command rebinds to its only tab ([tab_rebound], never tab_gone), the profile says renamed from ${OLD}`, { out: t2.out.slice(-300), err: t2.err.slice(-500), lockNow, hosts: k._reg().browsers[roll.id].hosts, chromes: chromesOn(roll.dir) });
      c = await run(sR, ['open', PAGE('ROLL2')]);
      const t3 = await run(sR, ['get', 'title']);
      ok(gateOf(c.ok) && gateOf(/ROLL2/.test(titleOf(t3))) && chromesOn(roll.dir) === 1, `⑩ …and it browses on in the relaunched Chrome ("${titleOf(t3)}"), still one Chrome`, { c, t3 });
      // THE STRANGER: a hostname this keeper never launched on — refused by name through the shipped CLI, the lock untouched,
      // no Chrome started
      await killBrowser(roll);
      const rs = relock(roll.dir, STRANGER);
      const t4 = await run(sR, ['get', 'title']);
      const lockStill = readLock(roll.dir);
      ok(!t4.ok && gateOf(/profile_locked/.test(t4.err)) && gateOf(t4.err.includes(STRANGER)) && gateOf(t4.err.includes(HOST)) && gateOf(/rm -f '/.test(t4.err)) && !/held by another browser process/.test(t4.err) && chromesOn(roll.dir) === 0 && lockStill === rs.now,
        `⑩ THE STRANGER on the real binary: a lock naming a hostname this keeper never launched on (${rs.now}) is refused by name — both hostnames and the one command; no Chrome, the lock untouched`, { err: t4.err.slice(-700), lockStill, chromes: chromesOn(roll.dir) });
      try { fs.unlinkSync(path.join(roll.dir, 'SingletonLock')); } catch { /* none */ }
      await boundedStop(k.stop(roll.id, { why: 'user' }), 'the keeper\'s stop of roll');
      active.delete('sess-8'); live.delete(KR);
    }
  } catch (e) { ok(false, 'the legs threw', e && (e.stack || e.message)); }
  finally {
    holdNow(true);   // B-1279: what the keeper's browsers and leases run, held while they live, before the stops
    WHO.say(ok);
    // B-1279 (主开发 r8537 F3): each product stop with the suite's own bound (30 s), said when it runs out or fails; the identity end follows
    ROAD.ran();
    try { for (const p of k.list().profiles) await boundedStop(k.stop(p.id), `the keeper's stop of ${p.id}`); } catch { /* none */ }
    try { for (const e of k.ephemerals()) await boundedStop(k.stop(e.profileId), `the keeper's stop of ${e.profileId}`); } catch { /* none */ }
    try { k.shutdown(); bridge.shutdown(); } catch { /* none */ }
    await boundedStop(new Promise((r) => srv.close(r)), 'the suite\'s own server\'s close', { ms: 10000 });
  }
})();

// B-1279 (主开发 r8222 (3)): the suite's own end and its verdict — what the run named, and what of it still stands
endDone = endAll();
console.log(`the end: ${endDone.ended.signalled.length} process(es) the run held ended by pid + start time (${endDone.ended.hard.length} by the hard signal) — ${endDone.v.line}`);
// B-737b: a run that started no process names none — its verdict is then said, never counted (a skipped run vouches for nothing)
const vj = verdictJudged(endDone.v, { ranDriver: !!version && !!CHROME });   // B-1279 (主开发 r8537): nothing named while a real driver ran is red
if (vj.judged) ok(vj.pass, vj.text, endDone.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
cleanup();
console.log(fail ? `\n${fail} FAILED (${pass} passed${skipped ? ', ' + skipped + ' skipped' : ''})` : `\nALL PASS (${pass}${skipped ? ', ' + skipped + ' skipped' : ''})`);
process.exit(fail ? 1 : 0);
