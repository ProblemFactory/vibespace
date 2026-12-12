#!/usr/bin/env node
// LANE DAEMON-ORPHAN-END (2026-10-08): an agent-browser daemon (and its Xvfb) with no browser, no lease and no
// conversation is ENDED by the keeper, by identity, after a said grace; a daemon the keeper did not start is REPORTED.
// ① the PURE verdict table (+ closed-world mutants: ending under a live lease / ending an unmarked daemon ⇒ red)
// ② the process-table reader's shape (Xvfb by child and by -auth, a client verb is not a daemon, the launch mark)
// ③ the REAL keeper over a fixture process table (ended by pid + starttime, leased / recent / running kept, unmarked
//    reported once, the boot sweep once, the row's words) ④ the browser-serve op + the agent's capability gate.
// LANE BROWSER-DAEMON-SURVIVES-UPDATE (B-1574, userW's four freezes after server auto-updates): THE OTHER HALF — a daemon no
// live record keeps whose browser ENDED (gone, or its endpoint silent) for the bound is ended whoever leases it; a SERVER
// RESTART re-owns each daemon of ours whose page answers and ends the rest. ① the table (kept / not kept × the bound) + the
// pre-fix control ⑤ the other half over time on a fake clock (a silent endpoint, a Chrome gone; the row + the journal say it;
// CONTROL the pre-fix verdict keeps both) ⑥ the boot (a stopped record's daemon whose page answers RE-OWNED, a silent one
// ENDED with its Chrome, a live record whose page answers nothing ENDED at adoption; CONTROL the pre-fix boot leaves them).
// LANE LEDGER-DEDUP-LAW r12 (test-boot-loop-hold's law, red at 272 ms on a busy box): ⑦ THE CENSUS READS THE TABLE ONCE — the
// real keeper's boot census over a busy box's table (1 500 processes, 40 daemons) calls daemonsFromRows ONCE a pass, the
// call O(processes); CONTROL the pre-fix reader (inline, its per-daemon filters) — the same answer on random tables, and
// once more per daemon seen: ~40× the cost of one loop turn's census. The claim is a COUNT (test-ci-gate: no wall-clock
// bound in a fast suite): the row reads one call makes, through proxied rows.
// B-346d (主开发 r8989 / r9284 / r9290 / r9311, lane lg-store-writes): ⑨ THE STOP BY IDENTITY — what the profile's namespace still runs
// (a conversation's session daemon; a daemon restarted under the record) is ended by its pid and start, or left and said with its pid,
// even when the keeper's own daemon died first (S5 of the probe on the real driver) or the record is not live (the early return); a
// person's Stop never says «stopped» while a daemon of it stands; never a mediated or an ephemeral profile's. A BOOT re-owns a daemon
// restarted under the record only on PROOF (its namespace folder, its start), else REPORTS and leaves it. NOT ANSWERED IS NOT DEAD: the
// recorded process whose session info ran out (a page's own dialog holds the driver ~27 s, measured) and whose pages answer stays live
// at a hub start's adoption and at the boot's re-own, and an EPHEMERAL start that finds its recorded daemon silent never launches a second
// under the same pairs (主开发 r9311). Each with its red (the release's copy).
// LANE ENGINE-SPI-EGRESS L3 (CloakBrowser leaves the core): ⑧ WHAT THE OLD VERSION RAN IS ENDED, NEVER ADOPTED — a record a boot
// migration marked `endAtBoot` is ended by identity at the keeper's first boot (the daemon by pid + starttime, its browser by its
// directory) BEFORE adoption and before its proxy is re-bound; a pid that is another process now is never signalled (CONTROLS: the
// pre-L3 keeper adopts it; a keeper that ends it after the re-bind holds its port) — and an install marker of a kind this version no
// longer installs has its step ended by identity, or let go when it cannot be proven (CONTROL: the pre-L3 slot leaves it running).
// 主开发 r10093 (lane lg-store-writes): THE SPLIT — ⑨ and ⑩ start and end REAL children (/bin/sleep stand-ins named agent-browser and node
// children, judged by number and start, each scene with its red keeper copy): they run in the HEAVY twin test-browser-orphans-keeper (this
// file with ORPHANS_KEEPER_SCENES=1, the hosted class), moved VERBATIM inside one guard; the fast row keeps ① to ⑧. In both halves a
// start or an end is waited BY ORDER (startedAll / tickPast / endedBy: a bounded poll on the thing itself); the one nap that stays is
// ⑧'s 200 ms, which proves a NON-ACTION (nothing may end an unproven step: no event to wait on).
import { createRequire } from 'module';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { deadPorts } from './scratch.mjs';
import { fileURLToPath } from 'url';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const landedU5b = () => { try { require('../src/store-writer.js').storeWriter().flushSync(); } catch { } };   // lane lg-store-writes U5b: browser-profiles.json is the store writer's — a read or a fixture write of the FILE lands what the writer owes first (the release's order)
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const O = require('../src/browser-orphans.js');
const K = require('../src/server/browser-keeper.js');
const S = require('../src/browser-serve.js');
const F = require('../src/browser-facts.js');
const { DeviceManager } = require('../src/agentd/client.js');
let pass = 0, fail = 0;
const ok = (c, msg, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 400) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-orphans-'));
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* none */ } });
const MIN = 60000, H = 60 * MIN, NOW = 1_800_000_000_000;
// r10093 (c): A STAND-IN's START AND END BY ORDER — never a fixed nap: a bounded poll on the thing itself. A child is STARTED when its
// /proc cmdline is its own spawn's argv (the exec happened: the keeper judges argv0 and the environment, both the exec's); a child that
// must be BORN AFTER another is spawned once the boot clock has passed that one's start tick (/proc/uptime and the stat starttime count
// the same clock, USER_HZ 100 — browser-facts reads them the same way); an END is the pid read gone. A premise that never comes is named
const step8 = () => new Promise((r) => setTimeout(r, 2));
async function startedAll(kids, ms = 5000) {
  const t0 = Date.now(), is = () => kids.every((k) => F.procCmdline(k.pid) === k.spawnargs.join('\0'));
  while (!is() && Date.now() - t0 < ms) await step8();
  if (!is()) throw new Error(`a stand-in never started within ${ms} ms: ${kids.map((k) => `${k.pid} ${JSON.stringify(F.procCmdline(k.pid))}`).join(', ')}`);
}
const ticksNow = () => { const [sec, cs = ''] = fs.readFileSync('/proc/uptime', 'utf8').split(' ')[0].split('.'); return Number(sec) * 100 + Number((cs + '00').slice(0, 2)); };
async function tickPast(st, ms = 2000) {
  const t0 = Date.now();
  while (ticksNow() <= st && Date.now() - t0 < ms) await step8();
  if (!(ticksNow() > st)) throw new Error(`the clock never passed the start tick ${st} within ${ms} ms`);
}
const endedBy = async (pid, ms = 2000) => { const t0 = Date.now(); while (F.pidAlive(pid) && Date.now() - t0 < ms) await step8(); };

// ═══ ① THE VERDICT TABLE ═══
console.log('— ① the verdict table');
function table(V) {
  const bad = [];
  const E = V.BROWSER_ENDED_MS || 60000;
  const d = (x = {}) => ({ pid: 7, starttime: 70, owned: true, stoppedIdleAt: NOW - 2 * H, noBrowserSince: NOW - 2 * H, ...x });
  const row = (want, inp, label) => { const v = V.daemonVerdict({ now: NOW, graceMs: O.GRACE_MS, ...inp }); if (v.act !== want) bad.push(`${label}: ${v.act} (${v.why})`); };
  // NO LIVE RECORD KEEPS IT (a stopped record, or none — `stoppedIdleAt` set): its browser ENDED ≥ the bound ⇒ ended, whoever
  // leases it and however recent its last command (lane browser-daemon-survives-update); inside the bound the old rules
  for (const conv of ['gone', 'running', null]) {
    for (const [age, past] of [[E - 1, false], [E, true], [O.GRACE_MS, true], [2 * H, true]]) {
      const base = { daemon: d({ noBrowserSince: NOW - age, stoppedIdleAt: NOW - age }), conversationAlive: conv };
      row(past ? 'end' : 'keep', base, `${conv} no-browser ${age}`);
      row('keep', { ...base, browserAlive: true }, `${conv} chrome alive ${age}`);
      row(past ? 'end' : 'keep', { ...base, leases: 1 }, `${conv} leased ${age}`);
      row(past ? 'end' : 'keep', { ...base, lastVerbAt: NOW - 1000 }, `${conv} a command 1 s ago ${age}`);
      row(past ? 'end' : 'keep', { ...base, lastViewerAt: NOW - 1000 }, `${conv} a viewer 1 s ago ${age}`);
      row('report', { ...base, daemon: { ...base.daemon, owned: false } }, `${conv} unmarked ${age}`);
      row('keep', { ...base, daemon: { ...base.daemon, starttime: null } }, `${conv} no starttime ${age}`);
      row(past ? 'end' : 'keep', { ...base, browserAlive: true, silentSince: NOW - age, leases: 1 }, `${conv} chrome alive, its endpoint silent ${age}`);
      row('keep', { ...base, browserAlive: true, silentSince: null, leases: 1 }, `${conv} chrome alive and answering ${age}`);
    }
  }
  // A LIVE RECORD KEEPS IT (`stoppedIdleAt` null — the tick's: healed in place while leased, closed by name, its hang the
  // unresponsive verdict's — never ended here): the daemon-orphan-end rules
  const k = (x = {}) => d({ stoppedIdleAt: null, ...x });
  for (const conv of ['gone', 'running', null]) {
    for (const [age, pastGrace] of [[O.GRACE_MS - 1, false], [O.GRACE_MS, true], [2 * H, true]]) {
      const base = { daemon: k({ noBrowserSince: NOW - age }), conversationAlive: conv };
      row(pastGrace && conv === 'gone' ? 'end' : 'keep', base, `kept ${conv} no-browser ${age}`);
      row('keep', { ...base, browserAlive: true, silentSince: NOW - 2 * H }, `kept ${conv} chrome silent 2 h ${age}`);
      row('keep', { ...base, leases: 1 }, `kept ${conv} leased ${age}`);
      row('keep', { ...base, lastVerbAt: NOW - O.GRACE_MS + 1 }, `kept ${conv} verb within grace ${age}`);
      row('keep', { ...base, lastViewerAt: NOW - 1000 }, `kept ${conv} viewer within grace ${age}`);
    }
  }
  return bad;
}
const bad = table(O);
ok(bad.length === 0, `the table holds (${3 * 4 * 9 + 3 * 3 * 5} rows: not kept / kept by a live record × running / archived / none × the bound and the grace × every input)`, bad);
ok(O.BROWSER_ENDED_MS === 60000 && O.SCAN_MS === 60000, 'the bound: 60 s after its browser ended (the census every 60 s ⇒ ended within 2 min)');
ok(O.rowNote(130 * MIN) === 'stopped — the daemon was ended after 2.2 h idle (restarts on the next command)', 'the row\'s words', O.rowNote(130 * MIN));
function mutant(from, to, name) {
  const src = fs.readFileSync(path.join(REPO, 'src/browser-orphans.js'), 'utf8');
  if (!src.includes(from)) throw new Error(`ANCHOR GONE ${JSON.stringify(String(from).slice(0, 80))} — the control's anchor is not in the source — move it with the product line (B-0d3e)`);
  const f = path.join(ROOT, `mut-${name}.js`); fs.writeFileSync(f, editAnchor(src, from, to, "src/browser-orphans.js"));
  return table(require(f));
}
const m1 = mutant("  if (num(leases) > 0) return { act: 'keep', why: 'a lease holds it' };\n", '', 'lease');
ok(gateOf(m1) && verdictOf(m1.some((x) => /leased/.test(x))), 'CONTROL: a patched copy that ends a daemon under a live lease is RED', m1);
const m2 = mutant("if (!d.owned) return { act: 'report'", "if (false) return { act: 'report'", 'unmarked');
ok(gateOf(m2) && verdictOf(m2.some((x) => /unmarked/.test(x))), 'CONTROL: a patched copy that ends an unmarked daemon is RED', m2);
const m3 = mutant('  if (d.stoppedIdleAt != null && d.starttime != null && !d.cdp) {\n', '  if (false) {\n', 'outlives');
ok(gateOf(m3) && gateOf(m3.some((x) => /^(gone|running|null) leased 600000: keep/.test(x))) && verdictOf(m3.some((x) => /endpoint silent/.test(x))), 'CONTROL: the pre-fix verdict (no other half) keeps a leased daemon whose browser ended 10 min ago, and one whose browser has not answered for 2 h — RED', m3 && m3.slice(0, 3));

// ═══ ② THE PROCESS TABLE ═══
console.log('— ② the process table');
const CFG = path.join(ROOT, 'data', 'browser-env');
const AB = '/opt/x/agent-browser-linux-x64';
const dmn = (pid, st, ago, env = {}) => ({ pid, ppid: 1, starttime: st, startedAt: NOW - ago, argv: [AB], env: { AGENT_BROWSER_DAEMON: '1', ...env } });
{
  const rows = [dmn(10, 100, H, { XAUTHORITY: '/tmp/agent-browser-xauth-a' }), { pid: 11, ppid: 1, starttime: 110, argv: ['Xvfb', ':99', '-displayfd', '5', '-auth', '/tmp/agent-browser-xauth-a'] },
    dmn(20, 200, H), { pid: 21, ppid: 20, starttime: 210, argv: ['/usr/bin/Xvfb', '-auth', '/tmp/agent-browser-xauth-b'] }, { pid: 22, ppid: 20, starttime: 220, argv: ['/opt/chrome/chrome', '--user-data-dir=/x'] }, { pid: 23, ppid: 22, starttime: 230, argv: ['/opt/chrome/chrome', '--type=renderer'] },
    { pid: 30, ppid: 1, starttime: 300, argv: [AB, 'open', 'x'], env: {} }];
  const ds = O.daemonsFromRows(rows);
  ok(ds.length === 2 && !ds.some((x) => x.pid === 30), 'a client verb (no AGENT_BROWSER_DAEMON=1) is not a daemon', ds.map((x) => x.pid));
  ok(ds[0].xvfb.map((x) => x.pid).join() === '11' && ds[0].chrome.length === 0, 'the Xvfb whose -auth file the daemon\'s env names goes with it (not its child)', ds[0]);
  ok(ds[1].xvfb.map((x) => x.pid).join() === '21' && ds[1].chrome.map((x) => x.pid).join() === '22', 'its child Xvfb goes with it; its Chrome is the --type-less child (a renderer is not counted)', ds[1]);
  const ep = O.daemonsFromRows([dmn(40, 400, H), { pid: 41, ppid: 40, starttime: 410, argv: ['/usr/bin/google-chrome', '--remote-debugging-port=42173', '--user-data-dir=/tmp/x/agent-browser-chrome-1', 'about:blank'] }])[0];
  ok(ep.chrome[0].port === 42173 && ep.chrome[0].dir === '/tmp/x/agent-browser-chrome-1', 'lane browser-daemon-survives-update: its Chrome\'s endpoint is read off the Chrome\'s own argv (the main process\'s is NUL-separated — measured; a child rewrites its title)', ep.chrome);
  ok(JSON.stringify(O.daemonMark({ AGENT_BROWSER_CONFIG: path.join(CFG, 'machine-ephemeral-bk-0000000d.json') }, [CFG])) === '{"kind":"ephemeral","mark":"bk-0000000d"}'
    && O.daemonMark({ AGENT_BROWSER_CONFIG: path.join(CFG, 'machine.json') }, [CFG]) === null && O.daemonMark({ AGENT_BROWSER_CONFIG: '/elsewhere/machine-bp-00000001.json' }, [CFG]) === null,
  'the launch mark is read from the keeper\'s own config file (an unmarked machine.json / another directory is not ours)');
}

// ═══ ③ THE KEEPER OVER A FIXTURE PROCESS TABLE ═══
console.log('— ③ the keeper');
{
  const dataDir = path.join(ROOT, 'data'); fs.mkdirSync(CFG, { recursive: true });
  const prof = (n, label, extra = {}) => ({ id: `bp-0000000${n}`, label, dir: path.join(ROOT, 'prof-' + n), createdAt: NOW - 9 * H, ...extra });
  const recd = (n, pid, st) => ({ profileId: `bp-0000000${n}`, ns: `vs-bp-0000000${n}`, pid, starttime: st, state: 'stopped', stoppedBy: 'idle', endedAt: NOW - 2 * H, hostId: null, external: false });
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: [prof('a', 'Leased'), prof('b', 'Idle', { lastVerbAt: NOW - 2 * H }), prof('c', 'Recent', { lastVerbAt: NOW - MIN })],
    leases: [{ profileId: 'bp-0000000a', browserKey: 'bk-0000000a', at: NOW - 3 * H }],
    browsers: { 'bp-0000000a': recd('a', 9001, 111), 'bp-0000000b': recd('b', 9002, 222), 'bp-0000000c': recd('c', 9003, 333) } }));
  let rows = [dmn(9001, 111, 3 * H), dmn(9002, 222, 3 * H), dmn(9003, 333, 3 * H),
    dmn(9004, 444, 3 * H, { AGENT_BROWSER_CONFIG: path.join(CFG, 'machine-ephemeral-bk-0000000d.json') }), { pid: 9005, ppid: 9004, starttime: 555, argv: ['Xvfb', '-auth', '/tmp/agent-browser-xauth-d'] },
    dmn(9006, 666, 50 * H, { AGENT_BROWSER_CONFIG: '/home/someone/machine.json' }),
    dmn(9007, 777, 3 * H, { AGENT_BROWSER_CONFIG: path.join(CFG, 'machine-ephemeral-bk-0000000e.json') }),
    dmn(9008, 888, 3 * H, { AGENT_BROWSER_CONFIG: path.join(CFG, 'machine-ephemeral-bk-0000000f.json') }), { pid: 9009, ppid: 9008, starttime: 999, argv: ['/opt/chrome/chrome'] }];
  let clock = NOW, reads = 0; const ended = [], lines = [];
  const live = new Set(['bk-0000000a', 'bk-0000000e']);
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const keeper = K.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => live, install: false, log, now: () => clock,
    daemonTable: async () => { reads++; return rows; },
    endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((r) => !(r.pid === pid && r.starttime === st)); return 'ended'; } });
  await keeper.boot();
  ok(reads === 1, 'the boot sweep read the process table once', reads);
  ok(gateOf(ended.includes('9002:222')) && gateOf(ended.includes('9004:444')) && verdictOf(ended.includes('9005:555')), 'ENDED by pid + starttime: the stopped-idle record\'s daemon (no lease, no verb for 2 h) and the archived conversation\'s daemon WITH its Xvfb', ended);
  // lane browser-daemon-survives-update (the other half): no live record keeps them and their browser ended 3 h ago ⇒ ended
  // too, the leased one, the recently-used one and the running conversation's (each one's next command starts a fresh one)
  ok(verdictOf(['9001:111', '9003:333', '9007:777'].every((x) => ended.includes(x))), 'ENDED (the other half): the LEASED one, the recently-used one, the running conversation\'s — no live record keeps them and their browser ended 3 h ago', ended);
  ok(!ended.some((x) => /^900[68]:/.test(x)), 'KEPT: the one with a Chrome — and the unmarked one is never ended', ended);
  ok(lines.filter((l) => /pid 9006 .*reported, left running/.test(l)).length === 1, 'the unmarked daemon is REPORTED, once', lines.filter((l) => /9006/.test(l)));
  ok(verdictOf(lines.some((l) => /ended the browser daemon pid 9004 \(its browser ended 3 h ago and no live record keeps it; no browser for 3 h; conversation bk-0000000d\): ended; its Xvfb pid 9005 ended/.test(l))), 'ONE journal line per ending names the why, the conversation and its Xvfb', lines.filter((l) => /9004/.test(l)));
  const rb = JSON.parse((landedU5b(), fs).readFileSync(path.join(dataDir, 'browser-profiles.json'), 'utf8')).browsers['bp-0000000b'];
  ok(gateOf(rb) && rb.note === 'stopped — its browser daemon was ended at 08:00 UTC: its browser ended 3 h ago and no live record keeps it (the next command starts a fresh one)', 'the profile row says why it was ended and that the next command starts a fresh one', rb && rb.note);
  ok(require('../src/browser-verbs.js').browserCell(keeper.browserOf('bp-0000000a')) === keeper.browserOf('bp-0000000a').note, '`status` says it too (its browser cell is the row\'s words — never a silent exit)', require('../src/browser-verbs.js').browserCell(keeper.browserOf('bp-0000000a')));
  await keeper.tick();
  ok(reads === 1, 'a tick inside the scan interval does not re-walk (the boot sweep ran once)', reads);
  clock = NOW + 7 * H; const n0 = ended.length; await keeper.tick();
  ok(reads === 2 && ended.length === n0 && !ended.some((x) => /^9006:|^9008:/.test(x)), 'a later census ends nothing more: the unmarked one and the one with a Chrome (no endpoint to ask) stay', { reads, ended });
  ok(lines.filter((l) => /pid 9006 .*reported/.test(l)).length === 1, 'the report is not repeated tick after tick');
  keeper.shutdown();
}

// ═══ ⑤ lane browser-daemon-survives-update: THE OTHER HALF over time (a fake clock, a real silent endpoint) ═══
console.log('— ⑤ the other half: a daemon nobody keeps whose browser ended / stopped answering');
const net = require('net');
const silent = net.createServer((sk) => { sk.on('error', () => { }); }); // accepts, never answers (the measured wedged Chrome)
await new Promise((r) => silent.listen(0, '127.0.0.1', r));
const SILENT = silent.address().port;
const SRCDIR = path.join(REPO, 'src');
const absReq = (src, dir, map = {}) => editAnchor(src, /require\((['"])(\.\.?\/[^'"]+)\1\)/g, (m, q, rel) => 'require(' + JSON.stringify(map[rel] || path.resolve(dir, rel)) + ')', "the text handed to absReq()");
function keeperCopy(name, patches = [], orphans = null) {
  let ks = fs.readFileSync(path.join(SRCDIR, 'server/browser-keeper.js'), 'utf8');
  for (const [a, b] of patches) { if (!ks.includes(a)) return null; ks = editAnchor(ks, a, b, "src/server/browser-keeper.js"); }
  const f = path.join(ROOT, `keeper-${name}.js`); fs.writeFileSync(f, absReq(ks, path.join(SRCDIR, 'server'), orphans ? { '../browser-orphans.js': orphans } : {}));
  return require(f);
}
async function otherHalf(Kmod, tag) {
  const dataDir = path.join(ROOT, 'oh-' + tag, 'data'); const cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
  const T1 = NOW + 5 * MIN;
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: [{ id: 'bp-000000e1', label: 'Wedged', dir: path.join(ROOT, 'prof-h'), createdAt: NOW - 9 * H, lastVerbAt: T1 - 10000 }, { id: 'bp-000000e2', label: 'Gone', dir: path.join(ROOT, 'prof-i'), createdAt: NOW - 9 * H, lastVerbAt: T1 - 10000 }],
    leases: [{ profileId: 'bp-000000e1', browserKey: 'bk-000000e1', at: NOW - H }, { profileId: 'bp-000000e2', browserKey: 'bk-000000e2', at: NOW - H }],
    browsers: { 'bp-000000e1': { profileId: 'bp-000000e1', ns: 'vs-bp-000000e1', pid: 9101, starttime: 1101, state: 'stopped', lastError: 'the recorded daemon is alive but its namespace no longer answers', endedAt: NOW - H, hostId: null, external: false, cdpUrl: `ws://127.0.0.1:${SILENT}/devtools/browser/aaaaaaaa-0000` },
      'bp-000000e2': { profileId: 'bp-000000e2', ns: 'vs-bp-000000e2', pid: 9199, starttime: 1199, state: 'stopped', endedAt: NOW - H, hostId: null, external: false } } }));
  let rows = []; let clock = NOW; const ended = [], lines = [];
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(['bk-000000e1', 'bk-000000e2']), install: false, log, now: () => clock, tickMs: 3600e3, answerAskMs: 200,
    daemonTable: async () => rows, endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((r) => !(r.pid === pid && r.starttime === st)); return 'ended'; } });
  await kk.boot();
  // a wedged Chrome under a stopped record's daemon (its endpoint accepts and never answers), and a daemon of profile i's mark
  // whose Chrome has gone — both LEASED, a command 10 s ago
  rows = [{ ...dmn(9101, 1101, 2 * H), env: { AGENT_BROWSER_DAEMON: '1' } }, { pid: 9102, ppid: 9101, starttime: 1102, argv: ['/usr/bin/google-chrome', `--remote-debugging-port=${SILENT}`, '--user-data-dir=/tmp/x/agent-browser-chrome-h'] },
    { ...dmn(9103, 1103, 30000, { AGENT_BROWSER_CONFIG: path.join(cfg, 'machine-bp-000000e2.json') }), startedAt: T1 - 30000 }];
  clock = T1; await kk.tick();
  const at1 = ended.slice();
  clock = T1 + 61000; await kk.tick();
  const r = { at1, ended: ended.slice(), lines: lines.filter((l) => /ended the browser daemon pid 910/.test(l)), notes: { h: (kk.browserOf('bp-000000e1') || {}).note, i: (kk.browserOf('bp-000000e2') || {}).note }, cell: require('../src/browser-verbs.js').browserCell(kk.browserOf('bp-000000e1')) };
  kk.shutdown();
  return r;
}
{
  const oh = await otherHalf(K, 'fixed');
  ok(oh.at1.length === 0, '⑤ inside the bound: the wedged one (first seen silent) and the one whose browser went 30 s ago are KEPT', oh.at1);
  ok(gateOf(oh.ended.includes('9101:1101')) && gateOf(oh.ended.includes('9102:1102')) && verdictOf(oh.ended.includes('9103:1103')), '⑤ 61 s later: the daemon whose Chrome has not answered CDP for 61 s is ENDED WITH that Chrome, and the one whose browser ended 91 s ago is ended — each LEASED, a command 10 s before', oh.ended);
  ok(gateOf(oh.lines.some((l) => /pid 9101 \(its browser has not answered CDP for 1 min and no live record keeps it; its browser not answering\): ended; its browser pid 9102 ended/.test(l))) && verdictOf(oh.lines.some((l) => /pid 9103 \(its browser ended \d+ min ago and no live record keeps it; no browser for \d+ min\): ended/.test(l))), '⑤ the journal says each ending and why (never a silent exit)', oh.lines);
  ok(gateOf(/^stopped — its browser daemon was ended at \d\d:\d\d UTC: its browser has not answered CDP for 1 min/.test(oh.notes.h || '')) && gateOf(/^stopped — its browser daemon was ended at \d\d:\d\d UTC: its browser ended \d+ min ago/.test(oh.notes.i || '')) && oh.cell === oh.notes.h, '⑤ …and so do the rows and `status` (the record that named it; the mark\'s profile row for the one no record named)', oh.notes);
  const pre = path.join(ROOT, 'orphans-pre-fix.js');
  const osrc = fs.readFileSync(path.join(SRCDIR, 'browser-orphans.js'), 'utf8');
  fs.writeFileSync(pre, editAnchor(osrc, '  if (d.stoppedIdleAt != null && d.starttime != null && !d.cdp) {\n', '  if (false) {\n', "src/browser-orphans.js"));
  const Kpre = keeperCopy('pre-other-half', [], pre);
  const ctl = Kpre ? await otherHalf(Kpre, 'pre') : null;
  ok(gateOf(ctl) && !ctl.ended.some((x) => /^910[123]:/.test(x)), '⑤ CONTROL: the pre-fix verdict (no other half) keeps both — the wedged Chrome under a lease and the daemon whose browser is gone — the legs above can go red', ctl && ctl.ended);
}

// ═══ ⑥ lane browser-daemon-survives-update: A SERVER RESTART RE-OWNS OR ENDS (never leaves) ═══
console.log('— ⑥ a server restart re-owns the daemons whose page answers and ends the rest');
const [PJ, PK, PL, PM] = await deadPorts(4); // never answered: the page asks are the seam's (§81: no literal endpoint)
async function bootLeg(Kmod, tag) {
  const dataDir = path.join(ROOT, 'boot-' + tag, 'data'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
  const dirJ = path.join(ROOT, 'boot-' + tag, 'chrome-j'), dirK = path.join(ROOT, 'boot-' + tag, 'chrome-k'); fs.mkdirSync(dirJ, { recursive: true }); fs.mkdirSync(dirK, { recursive: true });
  fs.writeFileSync(path.join(dirJ, 'DevToolsActivePort'), `${PJ}\n/devtools/browser/aaaaaaaa-1111-jjjj\n`); fs.writeFileSync(path.join(dirK, 'DevToolsActivePort'), `${PK}\n/devtools/browser/aaaaaaaa-2222-kkkk\n`);
  // two REAL processes standing for two daemons whose records are LIVE (adoption judges pid + starttime on /proc)
  // row B-456e U1: each carries the launch config of THIS data folder, as a real daemon the keeper started does (the proof's fact)
  const sl = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(dataDir, 'browser-env', 'machine-bp-000000f3.json') }, stdio: 'ignore' });
  const sm = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(dataDir, 'browser-env', 'machine-bp-000000f4.json') }, stdio: 'ignore' });
  await startedAll([sl, sm]);   // r10093 (c): their exec, by order (was a 150 ms nap)
  const ID = { j: 'f1', k: 'f2', l: 'f3', m: 'f4' }; const P = (n) => ({ id: `bp-000000${ID[n]}`, label: n.toUpperCase(), dir: path.join(ROOT, 'prof-' + n), createdAt: NOW - 9 * H });
  const R = (n, pid, st, x = {}) => ({ profileId: `bp-000000${ID[n]}`, ns: `vs-bp-000000${ID[n]}`, pid, starttime: st, hostId: null, external: false, ...x });
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: ['j', 'k', 'l', 'm'].map(P), leases: ['j', 'k', 'l', 'm'].map((n) => ({ profileId: `bp-000000${ID[n]}`, browserKey: `bk-0000000${n === 'j' ? 'a' : n === 'k' ? 'b' : n === 'l' ? 'c' : 'd'}`, at: NOW - H })),
    browsers: { 'bp-000000f1': R('j', 9201, 2201, { state: 'stopped', endedAt: NOW - H, lastError: 'the recorded daemon is alive but its namespace no longer answers' }),
      'bp-000000f2': R('k', 9301, 3301, { state: 'stopped', endedAt: NOW - H }),
      'bp-000000f3': R('l', sl.pid, F.procStart(sl.pid), { state: 'ready', cdpUrl: `ws://127.0.0.1:${PL}/devtools/browser/aaaaaaaa-3333-llll` }),
      'bp-000000f4': R('m', sm.pid, F.procStart(sm.pid), { state: 'ready', cdpUrl: `ws://127.0.0.1:${PM}/devtools/browser/aaaaaaaa-4444-mmmm` }) } }));
  const daemonOf = { 'vs-bp-000000f1': 9201, 'vs-bp-000000f2': 9301, 'vs-bp-000000f3': sl.pid, 'vs-bp-000000f4': sm.pid };
  const page = (answered) => ({ list: true, pages: [{ targetId: 'T0000001', url: 'https://app.example/', answered, reached: answered }] });
  const asks = { [`ws://127.0.0.1:${PJ}/devtools/browser/aaaaaaaa-1111-jjjj`]: page(true), [`ws://127.0.0.1:${PK}/devtools/browser/aaaaaaaa-2222-kkkk`]: page(false), [`ws://127.0.0.1:${PL}/devtools/browser/aaaaaaaa-3333-llll`]: { list: false, error: 'timeout', pages: [] }, [`ws://127.0.0.1:${PM}/devtools/browser/aaaaaaaa-4444-mmmm`]: page(true) };
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), { info: async (ns) => (daemonOf[ns] ? { ok: true, active: true, pid: daemonOf[ns], raw: { code: 0 } } : { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout' } }) });
  let rows = [dmn(9201, 2201, 2 * H), { pid: 9202, ppid: 9201, starttime: 2202, argv: ['/usr/bin/google-chrome', `--user-data-dir=${dirJ}`] }, dmn(9301, 3301, 2 * H), { pid: 9302, ppid: 9301, starttime: 3302, argv: ['/usr/bin/google-chrome', `--user-data-dir=${dirK}`] }];
  const ended = [], lines = [], asked = [];
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(['bk-0000000a', 'bk-0000000b', 'bk-0000000c', 'bk-0000000d']), install: false, log, now: () => NOW, tickMs: 3600e3, runtime,
    pageAsk: async (url) => { asked.push(url); return asks[url] || { list: false, error: 'timeout', pages: [] }; },
    daemonTable: async () => rows, endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((r) => !(r.pid === pid && r.starttime === st)); return 'ended'; } });
  await kk.boot();
  const v = (n) => kk.browserOf(`bp-000000${ID[n]}`) || {};
  const r = { j: { state: v('j').state, pid: v('j').pid }, k: { state: v('k').state, note: v('k').note }, l: { state: v('l').state, lastError: v('l').lastError, alive: F.pidAlive(sl.pid) }, m: { state: v('m').state, alive: F.pidAlive(sm.pid) },
    ended: ended.slice(), lines: lines.filter((l) => /boot: the browser daemon/.test(l)), asked: asked.length, cdpJ: (JSON.parse((landedU5b(), fs).readFileSync(path.join(dataDir, 'browser-profiles.json'), 'utf8')).browsers['bp-000000f1'] || {}).cdpUrl };
  kk.shutdown();
  for (const c of [sl, sm]) { try { c.kill('SIGKILL'); } catch { /* gone */ } }
  return r;
}
{
  const b = await bootLeg(K, 'fixed');
  ok(b.j.state === 'ready' && b.j.pid === 9201 && b.cdpJ === `ws://127.0.0.1:${PJ}/devtools/browser/aaaaaaaa-1111-jjjj`, '⑥ a STOPPED record\'s daemon still running, its page answering: RE-OWNED — the record ready again on that daemon, its endpoint read from its Chrome\'s DevToolsActivePort', { j: b.j, cdpJ: b.cdpJ });
  ok(b.k.state === 'stopped' && gateOf(b.ended.includes('9301:3301')) && gateOf(b.ended.includes('9302:3302')) && verdictOf(/^stopped — its browser daemon was ended at 08:00 UTC: none of its 1 page\(s\) answered within the bound/.test(b.k.note || '')), '⑥ a stopped record\'s daemon whose page answers NOTHING: ENDED with its Chrome, by identity; its row says why and that the next command starts a fresh one', { k: b.k, ended: b.ended });
  ok(b.l.state === 'stopped' && !b.l.alive && verdictOf(/its browser does not answer CDP \(the page list: timeout\) — its daemon was ended at the restart \(ended\)/.test(b.l.lastError || '')), '⑥ a LIVE record whose daemon answers `session info` while its browser answers nothing: ENDED at the adoption (it was adopted ready before)', b.l);
  ok(b.m.state === 'ready' && verdictOf(b.m.alive), '⑥ a live record whose page answers: adopted (re-owned), left running', b.m);
  ok(b.lines.length === 4 && b.lines.filter((l) => /RE-OWNED/.test(l)).length === 2 && b.lines.filter((l) => /ENDED/.test(l)).length === 2, '⑥ ONE journal line per daemon the boot judged (2 re-owned, 2 ended), each with why', b.lines);
  const P1 = ['        if (cliAsked(i)) {\n', '        if (false) {\n'], P2 = ["        if (seenBy === 'boot' && unkept && browserAlive && p) {\n", '        if (false) {\n'];
  const Kpre = keeperCopy('pre-boot', [P1, P2]);
  const c = Kpre ? await bootLeg(Kpre, 'pre') : null;
  ok(gateOf(c) && c.l.state === 'ready' && gateOf(c.l.alive) && c.j.state === 'stopped' && !c.ended.some((x) => /^9301:|^9302:/.test(x)), '⑥ CONTROL: the pre-fix boot ADOPTS the live record whose browser answers nothing (ready on `session info` alone — the incident), leaves the answering daemon under its stopped record unowned and keeps the silent one\'s daemon + Chrome — the legs above can go red', c && { j: c.j, l: c.l, ended: c.ended });
}
silent.close();

// ═══ ⑧ lane engine-spi-egress L3: WHAT THE OLD VERSION RAN IS ENDED AT THE UPDATE, NEVER ADOPTED ═══
console.log('— ⑧ a record a boot migration marked is ended by identity before adoption; a retired install kind\'s step too');
const net8 = require('net');
const listening8 = (port) => new Promise((res) => { const c = net8.connect(port, '127.0.0.1'); c.once('connect', () => { c.destroy(); res(true); }); c.once('error', () => res(false)); });
const kids8 = new Set();
process.on('exit', () => { for (const k of kids8) { try { process.kill(k, 'SIGKILL'); } catch { /* gone */ } } });
const until8 = async (pred, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (pred()) return true; await new Promise((r) => setTimeout(r, 25)); } return pred(); };
const WHY8 = 'closed at the update: it ran CloakBrowser, which is now a plugin';
async function endLeg(Kmod, tag, waitMs = 6000) {
  const base = path.join(ROOT, 'end-' + tag), dataDir = path.join(base, 'data'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
  const dirA = path.join(base, 'prof-a'); fs.mkdirSync(dirA, { recursive: true });
  // REAL processes: the marked record's daemon, the Chrome it launched (its user-data-dir on its command line), and a process
  // standing at a recycled pid (another starttime on the record)
  const dA = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(dataDir, 'browser-env', 'machine-marked.json') /* row B-456e U1: the launch config of THIS data folder, as a daemon the keeper started carries */ }, stdio: 'ignore' });
  const cA = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)', '--', `--user-data-dir=${dirA}`], { stdio: 'ignore' });
  const sR = spawn('/bin/sleep', ['300'], { stdio: 'ignore' });
  for (const c of [dA, cA, sR]) kids8.add(c.pid);
  const cmd8 = (pid) => String(F.procCmdline(pid) || '');
  await until8(() => cmd8(dA.pid).includes('agent-browser-linux-x64') && cmd8(cA.pid).includes('--user-data-dir') && cmd8(sR.pid).includes('sleep'), 3000); // each has exec'd (its /proc names it)
  const [PE] = await deadPorts(1);
  const P8 = (id, label, dir) => ({ id, label, dir, provider: 'chromium', browser: { kind: 'plugin', id: 'fixture.engine' }, createdAt: NOW - H });
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: [P8('bp-000000a8', 'Marked', dirA), P8('bp-000000b8', 'Recycled', path.join(base, 'prof-b')), P8('bp-000000c8', 'Stopped', path.join(base, 'prof-c'))],
    leases: [{ profileId: 'bp-000000a8', browserKey: 'bk-000000a8', at: NOW - H }],
    browsers: {
      'bp-000000a8': { profileId: 'bp-000000a8', ns: 'vs-bp-000000a8', pid: dA.pid, starttime: F.procStart(dA.pid), state: 'ready', hostId: null, external: false, cdpUrl: `ws://127.0.0.1:${PE}/devtools/browser/aaaaaaaa-8888-aaaa`,
        browser: { pid: cA.pid, starttime: F.procStart(cA.pid), dir: dirA }, egress: { port: PE, engine: 'fixture.engine', label: 'Fixture', setting: 'plugin.fixture.engine.egressAllowlist', fallback: '' },
        endAtBoot: { why: WHY8, by: '2026-11-cloak-to-plugin' } },
      'bp-000000b8': { profileId: 'bp-000000b8', ns: 'vs-bp-000000b8', pid: sR.pid, starttime: 12345, state: 'ready', hostId: null, external: false, endAtBoot: { why: WHY8, by: '2026-11-cloak-to-plugin' } },
      'bp-000000c8': { profileId: 'bp-000000c8', ns: 'vs-bp-000000c8', pid: 2147483000, starttime: 1, state: 'stopped', hostId: null, external: false, endAtBoot: { why: WHY8, by: '2026-11-cloak-to-plugin' } } } }));
  // on a keeper that DOES adopt it, the daemon answers and its page answers (the strongest case: it would be re-owned, ready)
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), { info: async (ns) => (ns === 'vs-bp-000000a8' ? { ok: true, active: true, pid: dA.pid, raw: { code: 0 } } : { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout' } }) });
  const lines = [];
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(['bk-000000a8']), install: false, log, now: () => NOW, tickMs: 3600e3, runtime,
    pageAsk: async () => ({ list: true, pages: [{ targetId: 'T0000008', url: 'https://bank.example/', answered: true, reached: true }] }),
    daemonTable: async () => [], endIdentity: async () => 'ended' });
  await kk.boot();
  await until8(() => !F.pidAlive(dA.pid) && !F.pidAlive(cA.pid), waitMs);
  const v = (id) => kk.browserOf(id) || {};
  const r = { a: { state: v('bp-000000a8').state, lastError: v('bp-000000a8').lastError, note: v('bp-000000a8').note, mark: !!(kk._reg().browsers['bp-000000a8'] || {}).endAtBoot }, daemon: F.pidAlive(dA.pid), chrome: F.pidAlive(cA.pid), port: await listening8(PE),
    b: { state: v('bp-000000b8').state, lastError: v('bp-000000b8').lastError }, recycled: F.pidAlive(sR.pid), c: { state: v('bp-000000c8').state, mark: !!(kk._reg().browsers['bp-000000c8'] || {}).endAtBoot },
    lines: lines.filter((l) => /ended at the update/.test(l)) };
  kk.shutdown();
  for (const c of [dA, cA, sR]) { try { c.kill('SIGKILL'); } catch { /* gone */ } }
  return r;
}
{
  const e = await endLeg(K, 'fixed');
  ok(e.a.state === 'stopped' && !e.daemon && !e.chrome && !e.a.mark, '⑧ a MARKED live record is ENDED at the boot, never adopted: its daemon (pid + starttime) and the Chrome it launched (proven by its directory) are gone, the mark dropped', e);
  ok(e.a.lastError === `${WHY8} — ended at the update (ended)` && verdictOf(new RegExp(`^stopped — its browser daemon was ended at \\d\\d:\\d\\d UTC: ${WHY8}`).test(e.a.note || '')), '⑧ its row says why, in the migration\'s words (the keeper names no reason of its own)', e.a);
  ok(!e.port, '⑧ its proxy is NOT re-bound (nothing listens on the port its record named)', e.port);
  ok(e.b.state === 'stopped' && gateOf(e.recycled) && e.b.lastError === `${WHY8} — ended at the update (unproven)`, '⑧ a marked record whose pid is ANOTHER process now (another starttime): closed, the process NEVER signalled', e.b);
  ok(e.c.state === 'stopped' && !e.c.mark, '⑧ a mark on a stopped record is dropped (nothing to end)', e.c);
  ok(e.lines.length === 2 && gateOf(e.lines.some((l) => /"Marked" ended at the update: .* \(daemon pid \d+: ended; marked by 2026-11-cloak-to-plugin\)/.test(l))) && verdictOf(e.lines.some((l) => /"Recycled" ended at the update: .*unproven/.test(l))), '⑧ ONE journal line per marked browser: why, the result, who marked it', e.lines);
  const MARK_LINE = "      if (rec.endAtBoot) { if (isLocalRec(rec)) { await endMarked(rec, p); continue; }";
  const REBIND = "      if (v.state === 'ready' && rec.egress) { const eg = await egressAdopt(rec);";
  const pre = keeperCopy('pre-end-at-boot', [[MARK_LINE, '      if (false) { if (isLocalRec(rec)) { await endMarked(rec, p); continue; }']]);
  const c1 = pre ? await endLeg(pre, 'pre', 300) : null;
  ok(gateOf(c1) && c1.a.state === 'ready' && gateOf(c1.daemon) && verdictOf(c1.port), '⑧ CONTROL: the pre-L3 keeper ADOPTS the marked record — ready on the old daemon, its proxy listening again — the legs above can go red', c1 && { a: c1.a, daemon: c1.daemon, port: c1.port });
  const late = keeperCopy('late-end-at-boot', [[MARK_LINE, '      if (false) { if (isLocalRec(rec)) { await endMarked(rec, p); continue; }'], [REBIND, "      if (v.state === 'ready' && rec.egress) { await egressAdopt(rec); } if (rec.endAtBoot) { await endMarked(rec, p); continue; }\n" + REBIND]]);
  const c2 = late ? await endLeg(late, 'late', 300) : null;
  ok(gateOf(c2) && c2.a.state === 'stopped' && verdictOf(c2.port), '⑧ CONTROL: a keeper that ends it only AFTER the re-bind leaves its proxy holding the port — the "not re-bound" leg can go red', c2 && { a: c2.a, port: c2.port });
}
// round 2 (主开发's law C): a record THIS version cannot read — what a FAILED migration leaves on a running CloakBrowser (its profile on
// provider 'cloak', its egress the old {port, cloak: true}, NO mark) — is ended by identity like a marked one, said, its proxy never
// re-bound; never adopted behind an engine row that refuses every site
async function unreadLeg(Kmod, tag, waitMs = 6000) {
  const base = path.join(ROOT, 'unread-' + tag), dataDir = path.join(base, 'data'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
  const dirA = path.join(base, 'prof-a'), dirB = path.join(base, 'prof-b'); for (const d of [dirA, dirB]) fs.mkdirSync(d, { recursive: true });
  const dA = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(dataDir, 'browser-env', 'machine-dA.json') /* row B-456e U1: the launch config of THIS data folder */ }, stdio: 'ignore' });
  const cA = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1e9)', '--', `--user-data-dir=${dirA}`], { stdio: 'ignore' });
  const dB = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: path.join(dataDir, 'browser-env', 'machine-dB.json') /* row B-456e U1: the launch config of THIS data folder */ }, stdio: 'ignore' });
  for (const c of [dA, cA, dB]) kids8.add(c.pid);
  const cmd8 = (pid) => String(F.procCmdline(pid) || '');
  await until8(() => cmd8(dA.pid).includes('agent-browser-linux-x64') && cmd8(cA.pid).includes('--user-data-dir') && cmd8(dB.pid).includes('agent-browser-linux-x64'), 3000);
  const [PA, PB] = await deadPorts(2);
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: [{ id: 'bp-000000d8', label: 'Cloaked', dir: dirA, provider: 'cloak', fingerprintSeed: 4242, createdAt: NOW - H }, { id: 'bp-000000e8', label: 'Old proxy', dir: dirB, provider: 'chromium', createdAt: NOW - H }],
    leases: [{ profileId: 'bp-000000d8', browserKey: 'bk-000000d8', at: NOW - H }],
    browsers: {
      'bp-000000d8': { profileId: 'bp-000000d8', ns: 'vs-bp-000000d8', pid: dA.pid, starttime: F.procStart(dA.pid), state: 'ready', hostId: null, external: false, cdpUrl: `ws://127.0.0.1:${PA}/devtools/browser/dddddddd-8888-dddd`,
        browser: { pid: cA.pid, starttime: F.procStart(cA.pid), dir: dirA }, egress: { port: PA, cloak: true } },
      'bp-000000e8': { profileId: 'bp-000000e8', ns: 'vs-bp-000000e8', pid: dB.pid, starttime: F.procStart(dB.pid), state: 'ready', hostId: null, external: false, egress: { port: PB, cloak: true } } } }));
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), { info: async (ns) => (ns === 'vs-bp-000000d8' || ns === 'vs-bp-000000e8' ? { ok: true, active: true, pid: ns === 'vs-bp-000000d8' ? dA.pid : dB.pid, raw: { code: 0 } } : { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout' } }) });
  const lines = [];
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(['bk-000000d8']), install: false, log, now: () => NOW, tickMs: 3600e3, runtime,
    serverSetting: (k) => (k === 'browser.cloak.egressAllowlist' ? 'bank.example' : undefined), // the user's old list, still stored (a failed migration stripped nothing)
    pageAsk: async () => ({ list: true, pages: [{ targetId: 'T000000D', url: 'https://bank.example/', answered: true, reached: true }] }),
    daemonTable: async () => [], endIdentity: async () => 'ended' });
  await kk.boot();
  await until8(() => !F.pidAlive(dA.pid) && !F.pidAlive(cA.pid) && !F.pidAlive(dB.pid), waitMs);
  const v = (id) => kk.browserOf(id) || {};
  const r = { a: { state: v('bp-000000d8').state, lastError: v('bp-000000d8').lastError }, b: { state: v('bp-000000e8').state, lastError: v('bp-000000e8').lastError },
    daemon: F.pidAlive(dA.pid), chrome: F.pidAlive(cA.pid), daemonB: F.pidAlive(dB.pid), port: await listening8(PA), portB: await listening8(PB),
    lines: lines.filter((l) => /ended at the update/.test(l)), adopted: lines.filter((l) => /adopted bp-000000[de]8/.test(l)) };
  kk.shutdown();
  for (const c of [dA, cA, dB]) { try { c.kill('SIGKILL'); } catch { /* gone */ } }
  return r;
}
{
  const u = await unreadLeg(K, 'fixed');
  ok(u.a.state === 'stopped' && !u.daemon && !u.chrome && gateOf(/its profile names a browser backend this version does not have \(«cloak»\) — ended at the update \(ended\)$/.test(u.a.lastError || '')) && !u.adopted.length,
    '⑧b a live record a FAILED migration left (provider cloak, the old proxy shape, no mark) is ENDED by identity — its daemon and its Chrome gone — never adopted', u);
  ok(u.b.state === 'stopped' && !u.daemonB && verdictOf(/its site-list proxy is a shape this version does not read/.test(u.b.lastError || '')), '⑧b …a record whose egress is the old {port, cloak: true} on a profile this version reads is ended the same way (no engine names its proxy)', u.b);
  ok(!u.port && !u.portB, '⑧b neither proxy is re-bound (nothing listens on the ports the records named — never an engine row that refuses every site)', { port: u.port, portB: u.portB });
  ok(u.lines.length === 2 && verdictOf(u.lines.some((l) => /"Cloaked" ended at the update: its profile names a browser backend this version does not have .*marked by this version\)/.test(l))), '⑧b ONE journal line per record: why, the result, by whom', u.lines);
  const UNREAD = '      const unread = unreadableRecordWhy(rec, p);';
  const blind = keeperCopy('unread-adopted', [[UNREAD, '      const unread = null;']]);
  const c9 = blind ? await unreadLeg(blind, 'blind', 300) : null;
  ok(gateOf(c9) && c9.a.state === 'ready' && gateOf(c9.daemon) && verdictOf(c9.port), '⑧b CONTROL: a keeper that does not judge what it can read ADOPTS the CloakBrowser record — ready on its daemon, its proxy listening again with nothing admitted — the legs above can go red', c9 && { a: c9.a, port: c9.port, daemon: c9.daemon });
}
{
  // the install slot: a marker of a kind this version no longer installs (its installer removed — a CloakBrowser install at the update)
  const BI = require('../src/server/browser-installs.js');
  async function retiredLeg(BImod, tag, proven, waitMs = 3000) {
    const tools = path.join(ROOT, 'retired-' + tag, 'data', 'browser-tools'); fs.mkdirSync(tools, { recursive: true });
    const step = spawn('/bin/sleep', ['300'], { stdio: 'ignore', detached: true }); kids8.add(step.pid);
    await until8(() => String(F.procCmdline(step.pid) || '').includes('sleep'), 3000);
    const marker = path.join(tools, 'install-running.json');
    fs.writeFileSync(marker, JSON.stringify({ kind: 'retired-kind', spec: 'gone@1.0.0', step: 'package', pid: step.pid, starttime: proven ? F.procStart(step.pid) : null, startedAt: NOW, stepAt: NOW, prefix: tools }));
    const lines = [];
    const slot = BImod.createSlot({ dataDir: path.dirname(tools), installDir: tools, log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) }, writeJsonAtomic: (f, o) => fs.writeFileSync(f, JSON.stringify(o)) });
    const re = slot.reattachInstall();
    if (proven) await until8(() => !F.pidAlive(step.pid), waitMs); else await new Promise((r) => setTimeout(r, 200));   // r10093 (c): the ONE nap kept — it proves a NON-ACTION (an unproven step is never ended): nothing happens, so there is no event to wait on
    const out = { re, alive: F.pidAlive(step.pid), marker: fs.existsSync(marker), busy: !!slot.installState.running, retired: typeof slot.retiredAtBoot === 'function' ? slot.retiredAtBoot() : null, lines: lines.slice() };
    try { process.kill(-step.pid, 'SIGKILL'); } catch { try { process.kill(step.pid, 'SIGKILL'); } catch { /* gone */ } }
    return out;
  }
  const p8 = await retiredLeg(BI, 'proven', true);
  ok(!p8.alive && !p8.marker && !p8.busy && gateOf(p8.retired) && p8.retired.kind === 'retired-kind' && p8.retired.result === 'ended' && p8.retired.step === 'package',
    '⑧ an install marker of a kind this version no longer installs: its running step is ENDED by identity (pid + starttime, its group), the marker gone, the slot free — and what the restart found is kept for the migration that tells the user', p8);
  ok(verdictOf(p8.lines.some((l) => /an install of a kind this version no longer runs \(retired-kind, pid \d+\) was found at the restart — its step was stopped by identity; what it left under .* stays where it is/.test(l))), '⑧ …said in the journal (what it left on disk stays)', p8.lines);
  const u8 = await retiredLeg(BI, 'unproven', false);
  ok(gateOf(u8.alive) && !u8.marker && gateOf(u8.retired) && u8.retired.result === 'let-go' && verdictOf(u8.lines.some((l) => /could not be proven .*: let go, never signalled/.test(l))), '⑧ …one whose pid cannot be proven the marker\'s (no starttime) is LET GO — never signalled, said', u8);
  const biSrc = fs.readFileSync(path.join(SRCDIR, 'server/browser-installs.js'), 'utf8');
  const RULE = "    if (m && typeof m === 'object' && !row) {\n";
  const preBI = biSrc.includes(RULE) ? (() => { const f = path.join(ROOT, 'installs-pre-retired.js'); fs.writeFileSync(f, absReq(editAnchor(biSrc, RULE, '    if (false) {\n', "src/server/browser-installs.js"), path.join(SRCDIR, 'server'))); return require(f); })() : null;
  const c8 = preBI ? await retiredLeg(preBI, 'pre', true, 300) : null;
  ok(gateOf(c8) && gateOf(c8.alive) && !c8.marker, '⑧ CONTROL: the pre-L3 slot DROPS the marker and leaves its step running unowned (no wall clock) — the legs above can go red', c8 && { alive: c8.alive, marker: c8.marker });
  // the keeper hands the finding on (the migration reads it: `retiredInstall`)
  const kd = path.join(ROOT, 'retired-keeper', 'data'); fs.mkdirSync(path.join(kd, 'browser-tools'), { recursive: true });
  fs.writeFileSync(path.join(kd, 'browser-tools', 'install-running.json'), JSON.stringify({ kind: 'retired-kind', spec: 'gone@1.0.0', step: 'binary', pid: 2147483000, starttime: 1, startedAt: NOW }));
  const kr = K.create({ dataDir: kd, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, now: () => NOW, tickMs: 3600e3 });
  const ri = typeof kr.retiredInstall === 'function' ? kr.retiredInstall() : null;
  ok(gateOf(ri) && ri.kind === 'retired-kind' && ri.result === 'gone' && ri.step === 'binary' && !fs.existsSync(path.join(kd, 'browser-tools', 'install-running.json')), '⑧ the keeper hands what its install slot found on to the boot migration (`retiredInstall`) — a step already gone is `gone`', ri);
  kr.shutdown();
}

// ═══ ④ THE SERVE OP + THE CAPABILITY GATE ═══
console.log('— ④ browser-serve end-daemon + the capability gate');
{
  const kid = spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1' }, stdio: 'ignore' });
  const other = spawn('/bin/sleep', ['300'], { stdio: 'ignore' });
  await startedAll([kid, other]);   // r10093 (c): their exec, by order (was a 150 ms nap)
  const st = F.procStart(kid.pid);
  const bs = { homeDir: ROOT, runtime: { info: async () => ({ active: true, pid: kid.pid }) } };
  const s1 = await S.runBrowserServeOp(bs, 'status', { profileId: 'bp-0000000a' });
  ok(gateOf(s1.ok) && gateOf(s1.daemon) && s1.daemon.pid === kid.pid && s1.daemon.starttime === st && s1.daemon.chrome === false, 'status answers the daemon facts (pid, starttime, chrome)', s1.daemon);
  const w = await S.runBrowserServeOp(bs, 'end-daemon', { profileId: 'bp-0000000a', pid: kid.pid, starttime: st + 1 });
  ok(w.ok === false && w.code === 'not_that_daemon' && verdictOf(F.pidAlive(kid.pid)), 'another starttime: refused, left running', w);
  const bo = { homeDir: ROOT, runtime: { info: async () => ({ active: true, pid: other.pid }) } };
  const n = await S.runBrowserServeOp(bo, 'end-daemon', { profileId: 'bp-0000000a', pid: other.pid, starttime: F.procStart(other.pid) });
  ok(n.ok === false && n.code === 'not_a_daemon' && verdictOf(F.pidAlive(other.pid)), 'a process that is not a browser daemon: refused, left running', n);
  const e = await S.runBrowserServeOp(bs, 'end-daemon', { profileId: 'bp-0000000a', pid: kid.pid, starttime: st });
  await endedBy(kid.pid);   // r10093 (c): its end, by order (was a 100 ms nap)
  ok(gateOf(e.ok) && e.result === 'ended' && !F.pidAlive(kid.pid), 'its daemon by pid + starttime: ended', e);
  try { other.kill('SIGKILL'); } catch { /* gone */ }
  const ask = async (caps, action) => { const self = { connect: async () => ({ info: { capabilities: caps } }), _request: async () => ({ result: { ok: true, asked: action } }) }; try { return await DeviceManager.prototype.browserServe.call(self, action, { profileId: 'bp-0000000a' }); } catch (x) { return { thrown: x.code, message: x.message }; } };
  const old = await ask(['browser-serve', 'browser-builds', 'browser-remove'], 'end-daemon');
  ok(old.thrown === 'end_daemon_unsupported' && verdictOf(/upgrade the agent/.test(old.message)), 'an agent without `browser-end-daemon` is never asked: end_daemon_unsupported by name', old);
  ok((await ask(['browser-serve', 'browser-end-daemon'], 'end-daemon')).asked === 'end-daemon', 'with the capability it is asked');
  const daemonSrc = fs.readFileSync(path.join(REPO, 'src/agentd/agentd.js'), 'utf8');
  ok(gateOf(/capabilities: \[[^\]]*'browser-end-daemon'[^\]]*\]/.test(daemonSrc)) && verdictOf(S.BROWSER_SERVE_OPS.includes('end-daemon')), 'the daemon announces `browser-end-daemon`; `end-daemon` is in the shared op table');
}

console.log('— ⑦ the census reads the table once (lane ledger-dedup-law r12)');
{
  const base = (p) => String(p || '').split('/').pop(), num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const daemonsFromRowsBefore = function (rows) { // 935a9f0b's, verbatim (its `base`/`num` are the module's)
    const all = (Array.isArray(rows) ? rows : []).filter((r) => r && Number.isInteger(r.pid));
    const byPid = new Map(all.map((r) => [r.pid, r]));
    const kids = (pid) => all.filter((r) => r.ppid === pid);
    const isXvfb = (r) => /^Xvfb$/.test(base((r.argv || [])[0]));
    const authOf = (r) => { const a = r.argv || []; const i = a.indexOf('-auth'); return i >= 0 ? String(a[i + 1] || '') : ''; };
    const isChrome = (r) => !isXvfb(r) && !/agent-browser/.test(base((r.argv || [])[0])) && !(r.argv || []).some((x) => /^--type=/.test(String(x)));
    // lane browser-daemon-survives-update: the Chrome's own endpoint (its DevTools port, its directory) off its argv
    const argOf = (r, k) => { const a = (r.argv || []).find((x) => String(x).startsWith(k + '=')); return a ? String(a).slice(k.length + 1) : null; };
    const daemons = all.filter((r) => /agent-browser/.test(base((r.argv || [])[0])) && r.env && r.env.AGENT_BROWSER_DAEMON === '1');
    return daemons.map((d) => {
      const near = [...kids(d.pid), ...kids(d.pid).flatMap((k) => kids(k.pid))];
      const xa = d.env && d.env.XAUTHORITY ? String(d.env.XAUTHORITY) : '';
      const xvfb = all.filter((r) => isXvfb(r) && (near.includes(r) || (xa && authOf(r) === xa)));
      return {
        pid: d.pid, ppid: d.ppid, cdp: !!(d.env && d.env.AGENT_BROWSER_CDP), starttime: d.starttime == null ? null : d.starttime, startedAt: num(d.startedAt), env: d.env || {},
        chrome: near.filter(isChrome).map((r) => ({ pid: r.pid, starttime: r.starttime, port: Number(argOf(r, '--remote-debugging-port')) || null, dir: argOf(r, '--user-data-dir') })),
        xvfb: [...new Set(xvfb)].map((r) => ({ pid: r.pid, starttime: r.starttime, auth: authOf(r) || null })),
        parentAlive: byPid.has(d.ppid),
      };
    });
  };
  let seed = 11; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const table = (n, d) => {
    const rows = [];
    for (let i = 0; i < n; i++) rows.push({ pid: 1000 + i, ppid: 1000 + Math.floor(rnd() * Math.max(1, i)), starttime: 5000 + i, startedAt: 0, argv: ['/usr/bin/bash', '-c', 'x'] });
    for (let k = 0; k < d; k++) {
      const p = 50000 + 10 * k, xa = `/tmp/agent-browser-xauth-${k}`;
      rows.push({ pid: p, ppid: 1, starttime: 9000 + k, startedAt: NOW - 3 * H, argv: ['/opt/agent-browser/agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1', XAUTHORITY: rnd() < 0.5 ? xa : '' } });
      rows.push({ pid: p + 1, ppid: p, starttime: 9100 + k, argv: ['/usr/bin/google-chrome', `--remote-debugging-port=${40000 + k}`, `--user-data-dir=/tmp/c${k}`] });
      rows.push({ pid: p + 2, ppid: rnd() < 0.5 ? p : 1, starttime: 9200 + k, argv: ['Xvfb', ':9' + k, '-auth', xa] });
      rows.push({ pid: p + 3, ppid: p + 1, starttime: 9300 + k, argv: ['/usr/bin/google-chrome', '--type=renderer'] });
    }
    return rows.sort(() => rnd() - 0.5);
  };
  let differ = 0;
  for (let i = 0; i < 200; i++) { const t = table(20 + Math.floor(rnd() * 300), 1 + Math.floor(rnd() * 12)); if (JSON.stringify(O.daemonsFromRows(t)) !== JSON.stringify(daemonsFromRowsBefore(t))) differ++; }
  const rows = table(1500, 40), dataDir = path.join(ROOT, 'data-census'); fs.mkdirSync(dataDir, { recursive: true });
  const real = O.daemonsFromRows; let calls = 0;
  O.daemonsFromRows = (r) => { calls++; return real(r); };
  try {
    const keeper = K.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, now: () => NOW, daemonTable: async () => rows, endIdentity: async () => 'ended' });
    await keeper.boot();
  } finally { O.daemonsFromRows = real; }
  // THE WORK, COUNTED: every field read of a row in one call (a Proxy per row) — the reader's, and the pre-fix one's
  const reads = (fn) => { let n = 0; const px = rows.map((r) => new Proxy(r, { get(t, k, rc) { n++; return Reflect.get(t, k, rc); } })); fn(px); return n; };
  const now = reads((r) => real(r)), was = reads((r) => daemonsFromRowsBefore(r));
  // the reader: ~6 field reads a row + one Xvfb match per daemon × Xvfb (40 × 40 here); the pre-fix one: the whole table per daemon
  ok(differ === 0 && calls === 1 && now <= 6 * rows.length + 2 * 40 * 40 && was > 40 * rows.length,
    `⑦ the census over a busy box's table (${rows.length} processes, 40 daemons) calls daemonsFromRows ${calls}× a pass, and a call reads ${now} row fields (${(now / rows.length).toFixed(1)} a row — linear in the processes + 40 × 40 Xvfb matches); the same answer as the pre-fix reader on ${200 - differ} of 200 random tables (CONTROL the pre-fix reader: ${was} row fields a call — ${(was / rows.length).toFixed(0)} a row, × the daemons — and the census called it once more per daemon seen: ${41 * was} reads a pass, test-boot-loop-hold's 272 ms hold)`,
    { differ, calls, now, was });
}


// ═══ 主开发 r10093: ⑨ and ⑩ run in the HEAVY twin test-browser-orphans-keeper (this file with ORPHANS_KEEPER_SCENES=1) — moved
// VERBATIM inside this one guard (not re-indented: the scenes share their helpers ⑨ → ⑩) ═══
const KEEPER_SCENES = process.env.ORPHANS_KEEPER_SCENES === '1';
if (!KEEPER_SCENES) console.log('— ⑨ and ⑩ run in the heavy twin test-browser-orphans-keeper (主开发 r10093: real stand-in children, slow for the fast tier)');
if (KEEPER_SCENES) {
console.log('— ⑨ B-346d: the Stop by identity over its namespace; a boot re-owns a restarted daemon only on proof; NOT ANSWERED IS NOT DEAD');
{
  // PURE: the namespace's verdict and the silent re-own
  const RUN = '/x/agent-browser/namespaces/vs-bp-00000091/run';
  const nv = O.namespaceVerdict([
    { session: 'vs-bk-000000a1', answered: true, active: true, pid: 501, socketDir: RUN, starttime: '1200' },
    { session: 'vs-bk-000000a2', answered: true, active: true, pid: 502, socketDir: '/elsewhere/run', starttime: '1300' },
    { session: 'vs-bk-000000a3', answered: true, active: true, pid: 503, socketDir: RUN, starttime: '900' },
    { session: 'vs-bk-000000a4', answered: false, tablePid: 504 },
    { session: 'vs-bk-000000a5', answered: true, active: false, pid: null },
    { session: 'vs-bk-000000a6', answered: true, active: true, pid: 506, socketDir: RUN, starttime: null }], { runDir: RUN, recStart: '1000' });
  ok(nv.prove.map((x) => x.pid).join() === '501' && nv.leave.map((x) => x.pid).join() === '502,503,504,506' && /did not answer/.test(nv.leave[2].why), '⑨ PURE: the namespace\'s verdict — proven only an answer whose socket folder is the record\'s namespace and whose start is at or after the record\'s; a foreign folder, an earlier start, no answer (its table pid named), no start: LEFT, each with its why; nothing running: nothing', nv);
  const reached = { list: true, pages: [{ targetId: 'T0000009', url: 'https://app.example/', answered: true, reached: true }] };
  ok(O.reownVerdict({ daemonAnswered: false, recorded: true, ask: reached }).act === 're-own' && O.reownVerdict({ daemonAnswered: false, recorded: true, ask: reached }).silent === true
    && O.reownVerdict({ daemonAnswered: false, recorded: false, ask: reached }).act === 'end' && O.reownVerdict({ daemonAnswered: false, recorded: true, ask: { list: true, pages: [{ answered: false, reached: false }] } }).act === 'end',
  '⑨ PURE: NOT ANSWERED IS NOT DEAD — the recorded process whose session info ran out and whose page answers is re-owned (silent); not the recorded one, or its pages silent too: the verdict stands (ended)');
}
// 主开发 r11522: THE PRODUCT'S OWN PROOF ON A STAND-IN — a daemon the hub started runs with the scene keeper's launch config in its
// own environment (row B-456e: the load proves a driver record by that fact of its recorded process, read off the loop); a stand-in
// the scene's record names as its own process carries it (`cfg`), so the scene walks a record the hub PROVED, as a person's machine has
const sleeper = (cfg = null) => spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', ...(cfg ? { AGENT_BROWSER_CONFIG: cfg } : {}) }, stdio: 'ignore' });
/** the scene keeper's launch config for a profile (`kind` 'machine') or an ephemeral's conversation (`kind` 'ephemeral'): the path the
 *  keeper's own builder names (machineConfigFile; each scene reads it back from its keeper, the premise below) */
const launchCfgOf = (dataDir, kind, mark) => path.join(dataDir, 'browser-env', `${kind === 'ephemeral' ? 'machine-ephemeral' : 'machine'}-${mark}.json`);
/** the premise a scene reads back from its own keeper: its record PROVED at the load (stamped with this hub, never set aside) and the
 *  stand-in's config the keeper's own builder's */
const premiseOf = (kk, pid0, cfg, kind, mark) => { const R = (kk._reg().browsers || {})[pid0] || {}; let own = null; try { own = kk.machineConfigFile(kind === 'ephemeral' ? 'ephemeral' : 'machine', mark); } catch (e) { own = `threw: ${e && e.message}`; } return { proven: !R.held && typeof R.hub === 'string' && R.hub.length > 0, held: R.held ? String(R.held.why || '') : null, cfgOwn: !!cfg && own === cfg }; };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
/** a stand-in killed and REAPED: polled, never a fixed wait (the row's own time, r9551 L8) */
const goneBy = async (pid, ms = 1000) => { const t0 = Date.now(); while (F.pidAlive(pid) && Date.now() - t0 < ms) await pause(10); };
/** one profile, its record and its namespace folder; `kind`: 'ready-dead' (the keeper's daemon ended alone, the record still ready),
 *  'stopped' (the record not live), 'mediated', 'ephemeral'; `foreign`: the lease answers from another namespace's folder */
async function stopLeg(Kmod, tag, { kind = 'ready-dead', foreign = false, why = 'user', stale = false, step = 0, table = null, staleRefusal = 'silent', again = null, lease = true, lockRun = false } = {}) {
  const base = path.join(ROOT, 'stop-' + tag), dataDir = path.join(base, 'data'), run = path.join(base, 'ns', 'run');
  fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true }); fs.mkdirSync(run, { recursive: true });
  const eph = kind === 'ephemeral', pid0 = eph ? 'bp-e0000091' : 'bp-00000091', ns = `vs-${pid0}`, KEY = 'bk-000000b1', LEASE = `vs-${KEY}`;
  const kd = sleeper(); await startedAll([kd]); const kst = F.procStart(kd.pid);
  await tickPast(kst); const ld = sleeper(); await startedAll([ld]);   // the conversation's session daemon: born after the keeper's (r10093 (c): a tick past its start, by order)
  const STALE = 'vs-bk-000000b9';   // r9551 (F1): a socket file whose session has no process (a daemon ended hard leaves exactly that)
  for (const n of [ns, ...(lease ? [LEASE] : []), ...(stale ? [STALE] : [])]) fs.writeFileSync(path.join(run, n + '.sock'), '');
  if (kind !== 'stopped' && kind !== 'ready-other') { try { kd.kill('SIGKILL'); } catch { } await goneBy(kd.pid); }   // the keeper's own daemon gone (a live record's Stop never waits its grace on a stand-in)
  const prof = { id: pid0, label: 'Stop ' + tag, dir: path.join(base, 'prof'), createdAt: NOW - 9 * H, ...(kind === 'mediated' ? { sharing: 'instance' } : {}), ...(eph ? { ephemeral: true, owner: { kind: 'conversation', id: KEY } } : {}) };
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [prof], leases: [{ profileId: pid0, browserKey: KEY, at: NOW - H }],
    browsers: { [pid0]: { profileId: pid0, ns, pid: kd.pid, starttime: kind === 'ready-other' ? Number(kst) - 1 : kst, socketDir: run, hostId: null, external: false, state: kind === 'stopped' ? 'stopped' : 'ready', ...(kind === 'stopped' ? { endedAt: Date.now() - MIN, lastError: 'the browser daemon exited while VibeSpace was down' } : {}) } } }));
  const asked = []; let phase2 = false;   // phase2: the lease's daemon ended by the first press (a second press asks it again)
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), {
    info: async (n, o) => { const sess = (o && o.extraEnv && o.extraEnv.AGENT_BROWSER_SESSION) || n; asked.push(sess); if (sess === STALE) return staleRefusal === 'cli' ? { ok: false, active: false, pid: null, raw: { code: 'browser_cli_unconfirmed', error: 'browser_cli_unconfirmed: a stand-in' } } : { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout', killed: true } }; if (phase2 && sess === LEASE) return { ok: true, active: false, pid: null, raw: { code: 0 } }; return sess === LEASE ? { ok: true, active: true, pid: ld.pid, socketDir: foreign ? path.join(base, 'other', 'run') : run, raw: { code: 0 } } : { ok: true, active: false, pid: null, raw: { code: 0 } }; },
    closeAll: async () => ({ ok: true, code: 0, stdout: '', stderr: '' }) });
  const lines = [], log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  let clk = Date.now(); const nowFn = step ? () => (clk += step) : () => Date.now();   // a stepping clock (the ladder's grace passes in a few real turns)
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([KEY]), install: false, log, tickMs: 3600e3, runtime, daemonTable: table ? table({ ldPid: ld.pid, ns, LEASE, STALE }) : async () => [], ...(step ? { now: nowFn } : {}) });
  let formed = true;   // r9923 (iv): the namespace folder refused at its read (mode 000) — a user that still reads it (root) forms no scene
  if (lockRun) { fs.chmodSync(run, 0o000); try { fs.readdirSync(run); formed = false; } catch { formed = true; } }
  let ans = null, err = null; try { ans = await kk.stop(pid0, { why }); } catch (e) { err = String(e && e.message); }
  if (lockRun) fs.chmodSync(run, 0o755);
  let ans2 = null;   // r9766 (c): the daemon a first press left standing is gone now — a second press reads the row again
  if (again === 'gone') { try { kd.kill('SIGKILL'); } catch { } await goneBy(kd.pid); phase2 = true; try { ans2 = await kk.stop(pid0, { why }); } catch (e) { err = err || String(e && e.message); } }
  const r = { formed, state2: ans2 && ans2.state, lastError2: (ans2 && ans2.lastError) || '', kdStands: F.pidAlive(kd.pid) && F.sameProcess(kd.pid, kst), leaseStands: F.pidAlive(ld.pid) && F.sameProcess(ld.pid, F.procStart(ld.pid)), leasePid: ld.pid, state: ans && ans.state, lastError: (ans && ans.lastError) || '', note: (ans && ans.note) || '', err, asked: asked.slice(), lines: lines.filter((l) => /namespace|NOT stopped|still stands/.test(l)) };
  kk.shutdown();
  for (const c of [kd, ld]) { try { c.kill('SIGKILL'); } catch { } }
  return r;
}
{
  const a = await stopLeg(K, 'a');
  ok(!a.leaseStands && a.state === 'stopped' && a.asked.includes('vs-bk-000000b1') && a.lines.some((l) => /ended 1 daemon of its namespace by identity: pid \d+ \(vs-bk-000000b1, ended\)/.test(l)), '⑨(a) the keeper\'s own daemon ended alone, the conversation\'s session daemon alive, the record still ready (the probe\'s S5): the Stop ENDS that daemon by its pid and start and says it', a);
  const b = await stopLeg(K, 'b', { kind: 'stopped' });
  ok(!b.leaseStands && !b.kdStands && b.state === 'stopped' && /the stop ended 2 daemons of this profile that still ran \(pid \d+, \d+\)/.test(b.note), '⑨(b) a record NOT live (stopped at a hub start) whose namespace still runs a session daemon and whose own recorded daemon still runs: a person\'s Stop is no no-op — both are ended by identity (r9551 F2b: a person can always end their own browser) and the row says so', b);
  const KNo = keeperCopy('no-sweep', [['    if (!names.length) return out;\n', '    return out;\n']]);
  const ar = KNo ? await stopLeg(KNo, 'a-red') : null, br = KNo ? await stopLeg(KNo, 'b-red', { kind: 'stopped' }) : null;
  ok(gateOf(ar) && ar.leaseStands && gateOf(br) && br.leaseStands, '⑨(a)(b) RED CONTROL (the release: no sweep of the namespace): the conversation\'s daemon still stands after the Stop, both forms', { ar, br });
  const m = await stopLeg(K, 'm', { kind: 'mediated' }), e = await stopLeg(K, 'e', { kind: 'ephemeral' });
  ok(m.leaseStands && !m.asked.includes('vs-bk-000000b1') && e.leaseStands && !e.asked.includes('vs-bk-000000b1'), '⑨(c) a MEDIATED profile and an EPHEMERAL one: their namespace is never swept — nothing asked, nothing ended', { m, e });
  const KNf = keeperCopy('no-filter', [[' || isEph(p) || isMediated(p) || starting.has(rec.profileId)) return out;', ' || starting.has(rec.profileId)) return out;']]);
  const mr = KNf ? await stopLeg(KNf, 'm-red', { kind: 'mediated' }) : null;
  ok(gateOf(mr) && !mr.leaseStands, '⑨(c) RED CONTROL (a copy without the filter): the mediated profile\'s conversation daemon is ended', mr);
  const f = await stopLeg(K, 'f', { foreign: true });
  ok(f.leaseStands && f.state === 'failed' && /NOT stopped — a daemon of this profile still stands: pid \d+ \(vs-bk-000000b1: its socket folder is not this record's namespace: not proven, left\)/.test(f.lastError), '⑨(e) what is NOT proven is LEFT and SAID with its pid; a person\'s Stop never answers «stopped» while it stands (the row reads failed)', f);
  const KNw = keeperCopy('stopped-alone', [["    if (why === 'user') { rec.state = 'failed'; rec.standing = true; }\n", "    if (why === 'user') { rec.standing = true; }\n"]]);
  const fr = KNw ? await stopLeg(KNw, 'f-red', { foreign: true }) : null;
  ok(gateOf(fr) && fr.leaseStands && fr.state === 'stopped', '⑨(e) RED CONTROL (a copy whose answer keeps «stopped»): the row says stopped while the daemon stands', fr);
}
/** the boot over a record whose daemon the table shows: `scene` 'silent' (the recorded process, its session info runs out, its page
 *  answers — adoption), 'replaced' (another daemon under the record's mark: proven or `foreign`) */
async function bootScene(Kmod, tag, { scene = 'silent', foreign = false, silentReplaced = false, bornBefore = false, ticks = false, proof = true } = {}) {
  const base = path.join(ROOT, 'boot9-' + tag), dataDir = path.join(base, 'data'), cfg = path.join(dataDir, 'browser-env'), run = path.join(base, 'ns', 'run');
  fs.mkdirSync(cfg, { recursive: true }); fs.mkdirSync(run, { recursive: true });
  const pid0 = 'bp-00000092', ns = `vs-${pid0}`, [PX] = await deadPorts(1);
  const own = proof ? launchCfgOf(dataDir, 'machine', pid0) : null;   // 主开发 r11522: the stand-ins run with what the table says they run with
  let old, ost, d, dst;
  if (bornBefore) { d = sleeper(own); await startedAll([d]); dst = F.procStart(d.pid); await tickPast(dst); old = sleeper(own); await startedAll([old]); ost = F.procStart(old.pid); }   // r10093 (c): a tick past d's start (was a 40 ms nap), so «born before» is strict   // the replaced daemon born BEFORE the record's (r9551 L2)
  else { old = sleeper(own); await startedAll([old]); ost = F.procStart(old.pid); await tickPast(ost); d = sleeper(own); await startedAll([d]); dst = F.procStart(d.pid); }
  if (scene === 'replaced') { try { old.kill('SIGKILL'); } catch { } await goneBy(old.pid); }
  const url = `ws://127.0.0.1:${PX}/devtools/browser/aaaaaaaa-9999-xxxx`;
  const recd = scene === 'silent' ? { pid: old.pid, starttime: ost, state: 'ready', cdpUrl: url } : { pid: old.pid, starttime: ost, state: 'ready', cdpUrl: url };
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: pid0, label: 'Boot ' + tag, dir: path.join(base, 'prof'), createdAt: NOW - 9 * H }], leases: [],
    browsers: { [pid0]: { profileId: pid0, ns, socketDir: run, hostId: null, external: false, ...recd } } }));
  const live = scene === 'silent' ? old : d;
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), { info: async () => (scene === 'silent' || silentReplaced ? { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout', killed: true } } : { ok: true, active: true, pid: d.pid, socketDir: foreign ? path.join(base, 'other', 'run') : run, raw: { code: 0 } }) });
  const dirC = path.join(base, 'chrome'); fs.mkdirSync(dirC, { recursive: true }); fs.writeFileSync(path.join(dirC, 'DevToolsActivePort'), `${PX}\n/devtools/browser/aaaaaaaa-9999-xxxx\n`);
  const rows = scene === 'replaced' ? [dmn(d.pid, dst, MIN, { AGENT_BROWSER_CONFIG: path.join(cfg, `machine-${pid0}.json`) }), { pid: 99001, ppid: d.pid, starttime: dst, argv: ['/usr/bin/google-chrome', `--user-data-dir=${dirC}`] }]
    : ticks ? [dmn(old.pid, ost, MIN, { AGENT_BROWSER_CONFIG: path.join(cfg, `machine-${pid0}.json`) }), { pid: 99002, ppid: old.pid, starttime: ost, argv: ['/usr/bin/google-chrome', `--user-data-dir=${dirC}`] }] : [];
  const lines = [], log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  let clk = Date.now();
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log, now: () => clk, tickMs: 3600e3, runtime,
    pageAsk: async () => ({ list: true, pages: [{ targetId: 'T0000092', url: 'https://app.example/', answered: true, reached: true }] }),
    daemonTable: async () => rows, endIdentity: async (pid, st) => { lines.push(`ENDED-BY-SEAM ${pid}:${st}`); for (const c of [old, d]) if (c.pid === pid) { try { c.kill('SIGKILL'); } catch { } } return 'ended'; } });   // the stand-in ended by its own handle (test-pid-identity: a suite signals no number of its own)
  await kk.boot();
  if (ticks) { for (const dt of [61_000, 122_000]) { clk += dt === 61_000 ? 61_000 : 61_000; try { await kk.orphanCensus('tick', clk, { force: true }); } catch (e) { lines.push(`CENSUS-THREW ${e && e.message}`); } } }   // r9551 (L7): the census a minute and two after a silent re-own
  const v = kk.browserOf(pid0) || {};
  if (lines.some((l) => l.startsWith(`ENDED-BY-SEAM ${live.pid}:`))) await goneBy(live.pid);   // r9766: a stand-in the seam killed is read once REAPED (a zombie reads alive on a quiet machine: the alone reading at ec4551990 caught it)
  const r = { state: v.state, pid: v.pid, note: v.note || '', notStartedByHub: !!v.notStartedByHub, liveStands: F.pidAlive(live.pid) && F.sameProcess(live.pid, F.procStart(live.pid)), livePid: live.pid, lines: lines.filter((l) => /boot: the browser daemon|ENDED-BY-SEAM|RE-OWNED|REPORTED/.test(l)), ...premiseOf(kk, pid0, own, 'machine', pid0) };
  kk.shutdown();
  for (const c of [old, d]) { try { c.kill('SIGKILL'); } catch { } }
  return r;
}
{
  const g = await bootScene(K, 'g');
  // 主开发 r11522: THE SCENES' PREMISE — the record a scene's law is walked on is one the hub PROVED (row B-456e), by its own stand-in's
  // environment; its control is the stand-in with no proof (the scene as it stood at 213e46a56): the load sets that record aside
  ok(g.proven && g.cfgOwn, '⑨ THE SCENES\' PREMISE (主开发 r11522): the stand-in runs with the scene keeper\'s own launch config (the path its builder names) and the load PROVES the record by it — stamped with this hub, never set aside', { proven: g.proven, held: g.held, cfgOwn: g.cfgOwn });
  const g0 = await bootScene(K, 'g-noproof', { proof: false });
  ok(!g0.proven && !!g0.held && g0.liveStands, '⑨ THE PREMISE\'S CONTROL (the stand-in with no proof): the load sets the record aside, and its process stands', { proven: g0.proven, held: g0.held, liveStands: g0.liveStands });
  ok(g.state === 'ready' && g.liveStands && /a page's own dialog may be holding it/.test(g.note), '⑨(g) NOT ANSWERED IS NOT DEAD at a hub start: the recorded daemon (its pid and start) whose session info ran out while its page answers stays LIVE, left running, and the row says why once', g);
  const KNg = keeperCopy('silent-ends', [['          own = O.reownVerdict({ daemonAnswered: answered, active, ask: active || !answered ? await askPages(rec) : null, recorded: true });', '          own = O.reownVerdict({ daemonAnswered: answered, active, ask: active ? await askPages(rec) : null });']]);
  const gr = KNg ? await bootScene(KNg, 'g-red') : null;
  ok(gateOf(gr) && !gr.liveStands && gr.state !== 'ready', '⑨(g) RED CONTROL (the release\'s adoption): the silent recorded daemon is ENDED at the hub start', gr);
  const h = await bootScene(K, 'h', { scene: 'replaced' });
  ok(h.state === 'ready' && h.pid === h.livePid && h.notStartedByHub && h.liveStands, '⑨(f) a daemon RESTARTED under the record, PROVEN (it answers for the profile, its socket folder is the record\'s namespace, born after the record): re-owned, the row live and marked «not the process the hub recorded»', h);
  const i = await bootScene(K, 'i', { scene: 'replaced', foreign: true });
  ok(i.liveStands && i.state !== 'ready' && new RegExp(`a live browser daemon \\(pid ${i.livePid}\\) still holds this profile`).test(i.note) && !i.lines.some((l) => /ENDED-BY-SEAM/.test(l)), '⑨(f\') NOT proven (its socket folder is another namespace\'s): REPORTED and LEFT running — the row names its pid, nothing ended', i);
  const KNp = keeperCopy('no-proof', [['    if (!recorded) {\n      const proven =', '    if (false) {\n      const proven =']]);
  const ir = KNp ? await bootScene(KNp, 'i-red', { scene: 'replaced', foreign: true }) : null;
  ok(gateOf(ir) && ir.state === 'ready' && ir.pid === ir.livePid, '⑨(f\') RED CONTROL (the release\'s boot): the unproven daemon is RE-OWNED on its page alone', ir);
}


/** (h) an EPHEMERAL start whose recorded daemon is silent (its session info runs out) while that daemon is still the recorded process */
async function ephStart(Kmod, tag, { gone = false, refusal = 'silent', twice = false, seq = null, askMs = 0, press = false, table = null, proof = true } = {}) {
  const B = require('../src/browser-profiles.js');
  const base = path.join(ROOT, 'eph9-' + tag), dataDir = path.join(base, 'data'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
  const KEY = 'bk-000000c9', pairs = B.browserEnvFor({ browserKey: KEY, variant: B.VARIANTS.N, idleMs: 600000 });
  const own = proof ? launchCfgOf(dataDir, 'ephemeral', KEY) : null;   // 主开发 r11522: the ephemeral's own launch config (its conversation's mark)
  const d = sleeper(own); await startedAll([d]); const dst = F.procStart(d.pid);
  if (gone) { try { d.kill('SIGKILL'); } catch { } await goneBy(d.pid); }   // r9551 (L3): the recorded process GONE — the start launches anew
  const pid0 = 'bp-000000c9';
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
    profiles: [{ id: pid0, label: 'Ephemeral ' + tag, ephemeral: true, owner: { kind: 'conversation', id: KEY }, dir: null, createdAt: NOW - H }], leases: [],
    browsers: { [pid0]: { profileId: pid0, ns: `vs-${pid0}`, pid: d.pid, starttime: dst, state: 'stopped', endedAt: Date.now() - MIN, ephemeral: true, envPairs: pairs, hostId: null, external: false } } }));
  const launches = []; let calls = 0, clk = Date.now();
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  const runtime = Object.assign(Object.create(rt0), {
    info: async () => { const kind = seq ? seq[Math.min(calls++, seq.length - 1)] : refusal; if (askMs) clk += askMs; return kind === 'cli' ? { ok: false, active: false, pid: null, raw: { code: 'browser_cli_unconfirmed', error: 'browser_cli_unconfirmed: a stand-in' } } : { ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout', killed: true } }; },   // r9766: a refusal a call (seq); an ask that spends its bound on a clock that moves only there (askMs)
    launch: async (...a) => { launches.push(a[0]); return { ok: false, code: 1, stdout: '', stderr: 'a stand-in launch', error: 'a stand-in launch' }; } });
  const lines = [], log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([KEY]), install: false, log, tickMs: 3600e3, runtime, daemonTable: table ? table({ dPid: d.pid }) : async () => [], ...(askMs ? { now: () => clk } : {}) });
  let code = null, msg = '', msg2 = ''; try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-c9', envPairs: pairs, sessionName: 'c9' }); } catch (e) { code = (e && e.code) || String(e && e.message); msg = String((e && e.message) || ''); }
  if (twice) { try { await kk.ensureEphemeral({ browserKey: KEY, sessionId: 'sess-c9', envPairs: pairs, sessionName: 'c9' }); } catch (e) { msg2 = String((e && e.message) || ''); } }
  // r9766: THE PRESS IS REAL — the panel's row as the keeper builds it, a person's press on it (the route's own call), the row after
  let row1 = null, row2 = null, standsAfter = null;
  if (press) row1 = kk.ephemerals().find((x) => x.profileId === pid0) || null;   // press 'row': the row only (a red reads no more)
  if (press === true) { try { await kk.stop(pid0, { why: 'user' }); } catch { } await goneBy(d.pid); row2 = kk.ephemerals().find((x) => x.profileId === pid0) || null; standsAfter = F.pidAlive(d.pid) && F.sameProcess(d.pid, dst); }
  const rec = kk._reg().browsers[pid0] || {};
  const r = { row1, row2, standsAfter, code, msg, msg2, launches: launches.length, stands: F.pidAlive(d.pid) && F.sameProcess(d.pid, dst), pid: rec.pid, recPid: d.pid, state: rec.state, said: lines.some((l) => /NOT started again — its recorded daemon \(pid \d+\) is still that process/.test(l)), ...premiseOf(kk, pid0, own, 'ephemeral', KEY) };
  kk.shutdown();
  try { d.kill('SIGKILL'); } catch { }
  return r;
}
{
  const h = await ephStart(K, 'h');
  ok(h.proven && h.cfgOwn, '⑨ THE SCENES\' PREMISE, an ephemeral\'s (主开发 r11522): its stand-in runs with its conversation\'s own launch config (the path the keeper\'s builder names) and the start proves its record by it before it judges', { proven: h.proven, held: h.held, cfgOwn: h.cfgOwn });
  ok(h.code === 'browser_not_answering' && h.launches === 0 && h.stands && h.pid === h.recPid && h.state === 'stopped' && h.said, '⑨(h) NOT ANSWERED IS NOT DEAD for a START: an ephemeral start whose recorded daemon is silent but still that process by pid and start launches NO second under its pairs — it answers «the browser is not answering yet» by name, the record kept as it was, the daemon standing', h);
  const KNh = keeperCopy('eph-relaunch', [['      if (info && !info.ok && cliAsked(info) && prev && Number.isInteger(prev.pid)', '      if (false && info && !info.ok && cliAsked(info) && prev && Number.isInteger(prev.pid)']]);
  const hr = KNh ? await ephStart(KNh, 'h-red') : null;
  ok(gateOf(hr) && hr.launches >= 1, '⑨(h) RED CONTROL (the candidate\'s start): a SECOND launch under the same pairs over the silent daemon', hr);
}


console.log('— ⑩ B-346d\'s follow (主开发 r9551, the round wf_8807c426-b11): the opposite harm, the small items and the missing legs');
/** a copy of the PURE orphans module with one anchor edited, for a keeper copy to load (keeperCopy's third argument) */
function orphansCopy(name, from, to) {
  const t = editAnchor(fs.readFileSync(path.join(SRCDIR, 'browser-orphans.js'), 'utf8'), from, to, 'src/browser-orphans.js');
  const f = path.join(ROOT, `orphans-${name}.js`); fs.writeFileSync(f, /require\((['"])\.\.?\//.test(t) ? absReq(t, SRCDIR) : t); return f;   // a module with no relative require is copied as it is
}
{
  // F1: a stale socket file is not a daemon
  const st = await stopLeg(K, 'stale', { stale: true });
  ok(!st.leaseStands && st.state === 'stopped' && !/NOT stopped/.test(st.lastError) && st.asked.includes('vs-bk-000000b9'), '⑩ F1 A STALE SOCKET FILE IS NOT A DAEMON: a session whose socket file stands but does not answer, with no process of it in the table, is not said to stand — a person\'s Stop reads stopped (the file left where it is)', st);
  const KF1 = keeperCopy('stale-stands', [], orphansCopy('stale-stands', '      if (Number.isInteger(a.tablePid) && a.tablePid > 1) leave.push(', '      if (true) leave.push('));
  const str = KF1 ? await stopLeg(KF1, 'stale-red', { stale: true }) : null;
  ok(gateOf(str) && str.state === 'failed' && /NOT stopped — a daemon of this profile still stands: a daemon \(vs-bk-000000b9/.test(str.lastError), '⑩ F1 RED CONTROL (the cure\'s first form: a silent socket stands): the row reads failed «NOT stopped» with nothing standing', str);
  // F2b: a person's Stop of a not-live record ends its own recorded daemon (also with nothing else in its namespace)
  const KF2b = keeperCopy('own-left', [["        if (why === 'user' && isLocalRec(rec) && Number.isInteger(rec.pid) && rec.pid > 1 && pidVerdictOf(rec) === 'ours') {", '        if (false) {']]);
  const own = KF2b ? await stopLeg(KF2b, 'own-red', { kind: 'stopped' }) : null;
  ok(gateOf(own) && own.kdStands, '⑩ F2b RED CONTROL (no end of the recorded daemon): a person\'s Stop leaves the not-live record\'s own daemon running', own);
  // L5 (i): a not-live record whose sweep leaves an unproven daemon: a person's Stop reads failed, said
  const nl = await stopLeg(K, 'nl-left', { kind: 'stopped', foreign: true });
  ok(nl.leaseStands && nl.state === 'failed' && /NOT stopped — a daemon of this profile still stands: pid \d+ \(vs-bk-000000b1: its socket folder is not this record's namespace/.test(nl.lastError) && !nl.kdStands, '⑩ L5 a record NOT live whose namespace keeps a daemon not proven: a person\'s Stop reads failed and names it (its own recorded daemon ended)', nl);
  // S1 + S3: the clause replaces itself; a stop that is not a person's never reads «NOT stopped»
  const idle = await stopLeg(K, 'idle', { foreign: true, why: 'idle' });
  ok(idle.state === 'stopped' && /a daemon of this profile could not be ended: pid \d+/.test(idle.lastError) && !/NOT stopped/.test(idle.lastError), '⑩ S3 a Stop that is not a person\'s (idle): «stopped» with «a daemon of this profile could not be ended» — never «NOT stopped» on a stopped row', idle);
  // L4: the ladder's second look — the first look forced «ours» on a pid that is another start: never signalled
  const P1 = ['        const v = pidVerdictOf(rec);\n        if (v === \'ours\') {\n          recaptureBrowser(rec, \'the stop\');', '        const v = \'ours\';\n        if (v === \'ours\') {\n          recaptureBrowser(rec, \'the stop\');'];
  const KL4 = keeperCopy('first-look-ours', [P1]);
  const l4 = KL4 ? await stopLeg(KL4, 'l4', { kind: 'ready-other', step: 5000 }) : null;
  ok(gateOf(l4) && l4.kdStands, '⑩ L4 THE LADDER\'S SECOND LOOK: the first look made to pass on a pid that is ANOTHER start — the second, at the signal, sends nothing: that process stands', l4);
  const PK = ['process', 'kill('].join('.');   // the product's own signal call, spelled from pieces (test-pid-identity counts a suite's literal sites)
  const KL4r = keeperCopy('first-look-ours-no-second', [P1, [`          if (F.sameProcess(rec.pid, rec.starttime)) { try { ${PK}rec.pid, 'SIGTERM');`, `          { try { ${PK}rec.pid, 'SIGTERM');`], [`          if (F.pidAlive(rec.pid) && F.sameProcess(rec.pid, rec.starttime)) { try { ${PK}rec.pid, 'SIGKILL');`, `          if (F.pidAlive(rec.pid)) { try { ${PK}rec.pid, 'SIGKILL');`]]);
  const l4r = KL4r ? await stopLeg(KL4r, 'l4-red', { kind: 'ready-other', step: 5000 }) : null;
  ok(gateOf(l4r) && !l4r.kdStands, '⑩ L4 RED CONTROL (no second look): that other process is signalled and ended', l4r);
}
{
  // L1: restarted under the record AND silent at the re-own: reported and left
  const l1 = await bootScene(K, 'l1', { scene: 'replaced', silentReplaced: true });
  ok(l1.liveStands && l1.state !== 'ready' && new RegExp(`a live browser daemon \\(pid ${l1.livePid}\\) still holds this profile — not the process the hub recorded, and it did not answer its session info within its bound`).test(l1.note) && !l1.lines.some((l) => /ENDED-BY-SEAM/.test(l)), '⑩ L1 a daemon RESTARTED under the record and SILENT at the re-own (the commonest real case): REPORTED and LEFT, the row names its pid, nothing ended', l1);
  const KNp1 = keeperCopy('no-proof', [['    if (!recorded) {\n      const proven =', '    if (false) {\n      const proven =']]);   // the same copy as ⑨(f')'s (cached by its name)
  const l1r = KNp1 ? await bootScene(KNp1, 'l1-red', { scene: 'replaced', silentReplaced: true }) : null;
  ok(gateOf(l1r) && !l1r.liveStands && l1r.lines.some((l) => /ENDED-BY-SEAM/.test(l)), '⑩ L1 RED CONTROL (the release\'s boot): the silent restarted daemon is ENDED', l1r);
  // L2: the start-time half of the proof
  const l2 = await bootScene(K, 'l2', { scene: 'replaced', bornBefore: true });
  ok(l2.liveStands && l2.state !== 'ready' && /not proven this record's \(its socket folder or its start\)/.test(l2.note), '⑩ L2 THE START-TIME HALF: a restarted daemon born BEFORE the record\'s start is not proven — reported and left', l2);
  const KL2 = keeperCopy('no-start-proof', [[' && !(Number(d.starttime) < Number(rec.starttime));', ';']]);
  const l2r = KL2 ? await bootScene(KL2, 'l2-red', { scene: 'replaced', bornBefore: true }) : null;
  ok(gateOf(l2r) && l2r.state === 'ready' && l2r.pid === l2r.livePid, '⑩ L2 RED CONTROL (no start in the proof): the daemon born before the record is RE-OWNED', l2r);
  // L7: the census a minute and two after a silent re-own keeps it
  const l7 = await bootScene(K, 'l7', { ticks: true });
  ok(l7.state === 'ready' && l7.liveStands && !l7.lines.some((l) => /ENDED-BY-SEAM|CENSUS-THREW/.test(l)), '⑩ L7 a census tick 61 s and 122 s after a silent re-own: the record kept as not answered stays live and its daemon is never swept', l7);
  // 主开发 r11522: the anchor is the census's lookup as it stands (row B-456e U1 added «ownRec(r) &&»; the release's line is gone, so
  // the copy never formed and this control read null)
  const KL7 = keeperCopy('census-blind', [['        const rec = Object.values(reg.browsers).find((r) => isLocalRec(r) && ownRec(r) && r.pid === d.pid && r.starttime === d.starttime) || null;', '        const rec = null;']]);
  const l7r = KL7 ? await bootScene(KL7, 'l7-red', { ticks: true }) : null;
  ok(gateOf(l7r) && l7r.lines.some((l) => /ENDED-BY-SEAM/.test(l)), '⑩ L7 RED CONTROL (a census that does not count the kept record): the daemon is ended once its Chrome has not answered CDP for a minute', l7r);
}
{
  // L3: the ephemeral inverse — the recorded process gone: the start launches anew
  const l3 = await ephStart(K, 'l3', { gone: true });
  ok(l3.launches >= 1 && l3.code !== 'browser_not_answering', '⑩ L3 THE EPHEMERAL INVERSE: a recorded process already GONE does not hold the start — it launches anew (no conversation locked out)', l3);
  const KL3 = keeperCopy('guard-blind', [[' && F.pidAlive(prev.pid) && F.sameProcess(prev.pid, prev.starttime)) {', ') {']]);
  const l3r = KL3 ? await ephStart(KL3, 'l3-red', { gone: true }) : null;
  ok(gateOf(l3r) && l3r.launches === 0 && l3r.code === 'browser_not_answering', '⑩ L3 RED CONTROL (a guard without its identity): the gone process still refuses every start', l3r);
  // F2a: the second refusal says how long and what to press
  const f2 = await ephStart(K, 'f2a', { twice: true });
  ok(/the next command finds it/.test(f2.msg) && /has not answered for \d+ s \(2 tries\) — a page's own dialog may be holding it; press Stop on this browser in the Browser panel to end it/.test(f2.msg2), '⑩ F2a an ephemeral daemon that hangs: the first refusal says the next command finds it, the second says how long it has waited and WHAT TO PRESS', f2);
  const KF2 = keeperCopy('always-first', [['        const silent = !!(info.raw && info.raw.killed), first = !prev.silentSince;', '        const silent = !!(info.raw && info.raw.killed), first = true;']]);
  const f2r = KF2 ? await ephStart(KF2, 'f2a-red', { twice: true }) : null;
  ok(gateOf(f2r) && /the next command finds it/.test(f2r.msg2), '⑩ F2a RED CONTROL (the first words for ever): the second refusal still says the next command finds it', f2r);
  // F3: a refusal that is not silence keeps its own words
  const f3 = await ephStart(K, 'f3', { refusal: 'cli' });
  ok(f3.code === 'browser_cli_unconfirmed' && /refused its session info \(browser_cli_unconfirmed\)/.test(f3.msg) && !/dialog/.test(f3.msg) && f3.launches === 0, '⑩ F3 A REFUSAL THAT IS NOT SILENCE (the CLI not confirmed) gets its own code and words — never «a page\'s own dialog» — and still no second launch', f3);
  const KF3 = keeperCopy('all-silence', [['        const silent = !!(info.raw && info.raw.killed), first = !prev.silentSince;', '        const silent = true, first = !prev.silentSince;']]);
  const f3r = KF3 ? await ephStart(KF3, 'f3-red', { refusal: 'cli' }) : null;
  ok(gateOf(f3r) && /dialog may be holding it/.test(f3r.msg), '⑩ F3 RED CONTROL (every refusal read as silence): the CLI\'s refusal is told «a page\'s own dialog may be holding it»', f3r);
}

{
  // B-346d's SECOND and THIRD FOLLOWS (主开发 r9766; r9923) — each leg with its red. ONE red copy holds the form before each item (the first
  // follow's for the second's items, the second's for the third's): every scene judges its own item(s), and each patch reaches only its own
  // item's road in a scene. The scenes run SIDE BY SIDE (each its own folder, keeper and stand-ins): the suite stays inside its row's time
  const TV = await import(new URL('../src/lib/browser-trace-view.js', import.meta.url).href);
  const KF = keeperCopy('follow-reds', [
    // the second follow's items, as the first follow had them
    ['        silent: b && !B.isLiveBrowser(b) && b.silentSince ? { since: Number(b.silentSince) || 0, tries: Number(b.silentTries) || 0 } : null };', '        silent: null };'],
    ['        if (silent) { if (first) prev.silentSince = askedAt; prev.silentTries = (Number(prev.silentTries) || 0) + 1; }', '        if (first) prev.silentSince = now();\n        prev.silentTries = (Number(prev.silentTries) || 0) + 1;'],
    [', timedOut: i && i.raw ? !!i.raw.killed : null };', ' };'],
    ['catch { ds = []; tableRead = false; }', 'catch { ds = []; tableRead = true; }'],
    [' && (x.env.AGENT_BROWSER_NAMESPACE == null || x.env.AGENT_BROWSER_NAMESPACE === rec.ns)); if (d) a.tablePid = d.pid; }', '); if (d) a.tablePid = d.pid; }'],
    ["      if (left && why === 'user') { rec.standing = true; rec.standingText = left; if (leftOf) rec.standingOf = leftOf; else delete rec.standingOf; }", '      if (false) { }'],
    ['...((row && row.xvfb) || []).filter(ownX)]', '...((row && row.xvfb) || [])]'],
    // the third follow's items, as the second follow had them
    ['        const standGone = rec.standingOf ? subjectGone(rec.standingOf) : ownGone;', '        const standGone = ownGone;'],
    ["        const ownGone = own0 ? (own0.result === 'ended' || own0.result === 'gone') : (!isLocalRec(rec) || daemonGone(rec));", "        const ownGone = own0 ? (own0.result === 'ended' || own0.result === 'gone') : !(isLocalRec(rec) && Number.isInteger(rec.pid) && rec.pid > 1 && F.pidAlive(rec.pid));"],
    ["      if (!e || e.code !== 'ENOENT') { out.left.push(", "      if (false) { out.left.push("],
    ['for (const x of xs0) if (x.starttime != null) await endProcess(', 'for (const x of []) if (x.starttime != null) await endProcess(']]);
  ok(!!KF, '⑩ THE FOLLOWS\' RED COPY formed (every anchor found once)');
  const unreadable = () => async () => { throw new Error('the process table could not be read (a stand-in)'); };
  const staleRow = (c, nsv) => ({ pid: 4000001, ppid: 1, starttime: 99, argv: ['agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: c.STALE, AGENT_BROWSER_NAMESPACE: nsv || c.ns } });
  /** (e) + (a): the proven lease daemon's own child Xvfb, an -auth-matched one, and a silent session named only under another namespace */
  const xOut = async (Kmod, tag) => {
    const xs = {};
    const table = (c) => { xs.near = sleeper(); xs.shared = sleeper(); return async () => [
      { pid: c.ldPid, ppid: 1, starttime: F.procStart(c.ldPid), argv: ['agent-browser-linux-x64'], env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_SESSION: c.LEASE, AGENT_BROWSER_NAMESPACE: c.ns, XAUTHORITY: path.join(ROOT, 'a-person', '.Xauthority') } },
      { pid: xs.near.pid, ppid: c.ldPid, starttime: F.procStart(xs.near.pid), argv: ['Xvfb', ':91', '-auth', path.join(ROOT, 'its-own-auth')] },
      { pid: xs.shared.pid, ppid: 1, starttime: F.procStart(xs.shared.pid), argv: ['Xvfb', ':0', '-auth', path.join(ROOT, 'a-person', '.Xauthority')] },
      staleRow(c, 'vs-bp-0000ffff')]; };
    const r = await stopLeg(Kmod, tag, { kind: 'stopped', stale: true, table }); await goneBy(xs.near.pid);
    const o = { state: r.state, lastError: r.lastError, leaseStands: r.leaseStands, nearStands: F.pidAlive(xs.near.pid), sharedStands: F.pidAlive(xs.shared.pid) };
    for (const c of [xs.near, xs.shared]) { try { c.kill('SIGKILL'); } catch { } }
    return o;
  };
  /** (i) the record a live press leaves when its daemon ended and its BROWSER outlived the end (a Chrome in D-state: a stand-in cannot
   *  outlive SIGKILL, so the record is planted as that press writes it — the clause, and the process it names by number and start) */
  const clauseScene = async (Kmod, tag) => {
    const base = path.join(ROOT, 'clause-' + tag), dataDir = path.join(base, 'data'), run = path.join(base, 'ns', 'run'), prof = path.join(base, 'prof');
    for (const d0 of [path.join(dataDir, 'browser-env'), run, prof]) fs.mkdirSync(d0, { recursive: true });
    const kd = sleeper(), br = sleeper(); await startedAll([kd, br]);
    const kst = F.procStart(kd.pid), bst = F.procStart(br.pid);
    try { kd.kill('SIGKILL'); } catch { } await goneBy(kd.pid);
    const pid0 = 'bp-000000c1', clause = `its browser pid ${br.pid} survived SIGKILL`;
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: pid0, label: 'Clause ' + tag, dir: prof, createdAt: NOW - 9 * H }], leases: [],
      browsers: { [pid0]: { profileId: pid0, ns: `vs-${pid0}`, pid: kd.pid, starttime: kst, socketDir: run, hostId: null, external: false, state: 'failed', endedAt: Date.now() - MIN, stoppedBy: 'user', lastError: clause, standing: true, standingText: clause, standingOf: { kind: 'browser', pid: br.pid, starttime: bst }, browser: { pid: br.pid, starttime: bst, dir: prof } } } }));
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), { info: async () => ({ ok: true, active: false, pid: null, raw: { code: 0 } }), closeAll: async () => ({ ok: true, code: 0, stdout: '', stderr: '' }) });
    const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, tickMs: 3600e3, runtime, daemonTable: async () => [] });
    let ans = null; try { ans = await kk.stop(pid0, { why: 'user' }); } catch { }
    const r = { state: ans && ans.state, lastError: (ans && ans.lastError) || '', browserStands: F.pidAlive(br.pid) && F.sameProcess(br.pid, bst) };
    kk.shutdown(); try { br.kill('SIGKILL'); } catch { }
    return r;
  };
  /** (iii) a not-live record whose recorded number came round again (alive, ANOTHER start) and that still carries the silent mark */
  const markScene = async (Kmod, tag) => {
    const B = require('../src/browser-profiles.js');
    const base = path.join(ROOT, 'mark-' + tag), dataDir = path.join(base, 'data'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
    const KEY = 'bk-000000c3', pairs = B.browserEnvFor({ browserKey: KEY, variant: B.VARIANTS.N, idleMs: 600000 });
    const d = sleeper(); await startedAll([d]); const dst = F.procStart(d.pid);
    const pid0 = 'bp-000000c3';
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1,
      profiles: [{ id: pid0, label: 'Mark ' + tag, ephemeral: true, owner: { kind: 'conversation', id: KEY }, dir: null, createdAt: NOW - H }], leases: [],
      browsers: { [pid0]: { profileId: pid0, ns: `vs-${pid0}`, pid: d.pid, starttime: Number(dst) - 1, state: 'stopped', endedAt: Date.now() - MIN, ephemeral: true, envPairs: pairs, hostId: null, external: false, silentSince: Date.now() - 60000, silentTries: 2 } } }));
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([KEY]), install: false, log: { log() { }, warn() { }, error() { } }, tickMs: 3600e3, runtime: Object.create(rt0), daemonTable: async () => [] });
    const before = kk.ephemerals().find((x) => x.profileId === pid0) || null;
    try { await kk.stop(pid0, { why: 'user' }); } catch { }
    const after = kk.ephemerals().find((x) => x.profileId === pid0) || null;
    const mark = (kk._reg().browsers[pid0] || {}).silentSince;
    const r = { before: !!(before && before.silent), after: !!(after && after.silent), afterMark: mark != null, signalled: !(F.pidAlive(d.pid) && F.sameProcess(d.pid, dst)) };
    kk.shutdown(); try { d.kill('SIGKILL'); } catch { }
    return r;
  };
  /** the round's should: a not-live ephemeral's own daemon ended by a person's press — its own Xvfb (its child in the table) after it */
  const xvfbScene = async (Kmod, tag) => {
    const xs = {};
    const table = (c) => { xs.x = sleeper(); return async () => [{ pid: xs.x.pid, ppid: c.dPid, starttime: F.procStart(xs.x.pid), argv: ['Xvfb', ':93', '-auth', path.join(ROOT, 'its-own-auth-' + tag)] }]; };
    const r = await ephStart(Kmod, tag, { press: true, table });
    await goneBy(xs.x.pid);
    const out = { daemonEnded: r.standsAfter === false, xvfbStands: F.pidAlive(xs.x.pid) };
    try { xs.x.kill('SIGKILL'); } catch { }
    return out;
  };
  const [pr, prr, sq, sqr, n1, n1r, b1, b1r, c1, c1r, e1, e1r, c3, c3r, mk, mkr, fr, frr, x6, x6r, u] = await Promise.all([
    ephStart(K, 'press', { twice: true, press: true, askMs: 15000 }), KF ? ephStart(KF, 'press-red', { twice: true, press: 'row', askMs: 15000 }) : null,
    ephStart(K, 'seq', { seq: ['cli', 'silent'], twice: true }), KF ? ephStart(KF, 'seq-red', { seq: ['cli', 'silent'], twice: true }) : null,
    stopLeg(K, 'n1', { kind: 'stopped', lease: false, stale: true, table: unreadable }), KF ? stopLeg(KF, 'n1-red', { kind: 'stopped', lease: false, stale: true, table: unreadable }) : null,
    stopLeg(K, 'b1', { kind: 'stopped', lease: false, stale: true, staleRefusal: 'cli', table: (c) => async () => [staleRow(c, null)] }), KF ? stopLeg(KF, 'b1-red', { kind: 'stopped', lease: false, stale: true, staleRefusal: 'cli', table: (c) => async () => [staleRow(c, null)] }) : null,
    stopLeg(K, 'c1', { kind: 'ready-other', step: 5000, again: 'gone', lease: false }), KF ? stopLeg(KF, 'c1-red', { kind: 'ready-other', step: 5000, again: 'gone', lease: false }) : null,
    xOut(K, 'e1'), KF ? xOut(KF, 'e1-red') : null,
    clauseScene(K, 'c3'), KF ? clauseScene(KF, 'c3-red') : null,
    markScene(K, 'mk'), KF ? markScene(KF, 'mk-red') : null,
    stopLeg(K, 'fr', { kind: 'stopped', lease: false, lockRun: true }), KF ? stopLeg(KF, 'fr-red', { kind: 'stopped', lease: false, lockRun: true }) : null,
    xvfbScene(K, 'x6'), KF ? xvfbScene(KF, 'x6-red') : null,
    F.daemonRows({ procRoot: path.join(ROOT, 'no-proc-here') })]);
  const s1 = TV.ephemeralStopOf(pr.row1), s2 = TV.ephemeralStopOf(pr.row2);
  ok(/press Stop on this browser in the Browser panel/.test(pr.msg2) && !!pr.row1 && pr.row1.live === false && s1.enabled === true && /not answering — Stop ends it/.test(s1.title) && pr.standsAfter === false && s2.enabled === false,
    '⑩ MUST 1 THE PRESS IS REAL: the words name Stop in the Browser panel — and the row of that browser (not live) OFFERS it, with its own words («not answering — Stop ends it»); a person\'s press ends its own daemon, and the row offers it no more', { s1, s2, standsAfter: pr.standsAfter });
  ok(/has not answered for 30 s \(2 tries\)/.test(pr.msg2), '⑩ (d) the wait counted from the first ASK: two asks of 15 s each say 30 s', pr.msg2);
  ok(gateOf(prr) && TV.ephemeralStopOf(prr.row1).enabled === false, '⑩ MUST 1 RED CONTROL (today\'s row): the words name a Stop the row greys out («Not running»)', prr && TV.ephemeralStopOf(prr.row1));
  ok(gateOf(prr) && /has not answered for 15 s \(2 tries\)/.test(prr.msg2), '⑩ (d) RED CONTROL (from the first refusal): the same two asks say 15 s', prr && prr.msg2);
  ok(/refused its session info \(browser_cli_unconfirmed\)/.test(sq.msg) && /the next command finds it/.test(sq.msg2), '⑩ (r9766, the wait) a refusal that is not silence starts no wait: the first SILENCE after it says the next command finds it', sq);
  ok(gateOf(sqr) && /has not answered for \d+ s \(2 tries\)/.test(sqr.msg2), '⑩ (the wait) RED CONTROL (every refusal counted): the first silence is told it has waited two tries', sqr && sqr.msg2);
  ok(n1.state === 'failed' && /NOT stopped — a daemon of this profile still stands: a daemon \(vs-bk-000000b9: [\s\S]*?, and the process table could not be read \(its socket file [^)]*\/vs-bk-000000b9\.sock\): not proven, left\)/.test(n1.lastError), '⑩ MUST 2 NOT READ IS NEVER EMPTY: a table that threw keeps the session that did not answer LEFT and named («the process table could not be read») — a person\'s Stop reads failed, never stopped', n1.lastError);
  ok(gateOf(n1r) && n1r.state === 'stopped', '⑩ MUST 2 RED CONTROL (a table that threw read as empty): the row says stopped while that session may stand', n1r && n1r.state);
  ok(Array.isArray(u) && u.length === 0 && u.unread === true, '⑩ MUST 2 the facts\' table: a /proc that cannot be read answers no rows MARKED unread (never a plain «none»)', { n: u.length, unread: u.unread });
  ok(b1.state === 'failed' && /pid 4000001 \(vs-bk-000000b9: it refused its session info: not proven, left\)/.test(b1.lastError) && !/dialog/.test(b1.lastError), '⑩ (b) + the leg gap: a session that REFUSED its info and has a process of this namespace in the table is named with that pid, «refused» — never «a page\'s own dialog» — and the row reads failed', b1.lastError);
  ok(gateOf(b1r) && /pid 4000001/.test(b1r.lastError) && !/refused its session info/.test(b1r.lastError), '⑩ (b) RED CONTROL (the ask\'s fact not carried): the refusal is not told as one', b1r && b1r.lastError);
  ok(c1.state === 'failed' && /not provably ours/.test(c1.lastError) && c1.state2 === 'stopped' && !/not provably ours/.test(c1.lastError2), '⑩ (c) a row a live Stop left failed with a survivor clause reads STOPPED at the next press once that daemon is gone — the clause goes with it', { s1: c1.state, s2: c1.state2, e2: c1.lastError2 });
  ok(gateOf(c1r) && c1r.state2 === 'failed' && /not provably ours/.test(c1r.lastError2), '⑩ (c) RED CONTROL (the clause kept): the row stays failed naming a daemon that is gone', c1r && c1r.lastError2);
  ok(e1.leaseStands === false && e1.nearStands === false && e1.sharedStands === true, '⑩ (e) a proven daemon ended by the Stop: its OWN Xvfb (its child) ended after it; an Xvfb matched only by an equal -auth path (a display the person\'s desktop may share) STANDS', e1);
  ok(e1.state === 'stopped' && !/4000001/.test(e1.lastError), '⑩ (a) the same session name in ANOTHER profile\'s namespace (a lease repeats it) is not this profile\'s: nothing named, stopped', e1);
  ok(gateOf(e1r) && e1r.sharedStands === false, '⑩ (e) RED CONTROL (every -auth-matched Xvfb): the shared display is ended', e1r);
  ok(gateOf(e1r) && e1r.state === 'failed' && /4000001/.test(e1r.lastError), '⑩ (a) RED CONTROL (the session name alone): another profile\'s live daemon is named as standing here', e1r && e1r.lastError);
  ok(c3.state === 'failed' && /its browser pid \d+ survived SIGKILL/.test(c3.lastError) && c3.browserStands, '⑩ (i) THE CLAUSE FOLLOWS ITS OWN SUBJECT: a live press left «its browser pid N survived SIGKILL» (its daemon ended); a second press while that BROWSER still stands (by its number and start) reads failed, the clause kept', c3);
  ok(gateOf(c3r) && c3r.state === 'stopped' && !/survived SIGKILL/.test(c3r.lastError) && c3r.browserStands, '⑩ (i) RED CONTROL (today\'s form: the clause judged by the record\'s daemon): the row reads stopped while the browser it named still stands', c3r);
  const toFailed = TV.stopToastOf({ browser: { state: c3.state, lastError: c3.lastError } }, 'Clause c3'), toStopped = TV.stopToastOf({ browser: { state: 'stopped' } }, 'Clause c3');
  ok(toFailed.type === 'error' && /Clause c3 is NOT stopped — something it named still stands/.test(toFailed.text) && !/^Stopped /.test(toFailed.text) && toStopped.text === 'Stopped Clause c3', '⑩ (ii) THE TOAST SAYS WHAT THE KEEPER REPLIED: a reply that reads failed is told «NOT stopped» (an error toast), never «Stopped»; a reply that reads stopped is told «Stopped» (its control beside it)', { toFailed, toStopped });
  ok(mk.before === true && mk.after === false && mk.afterMark === false && mk.signalled === false, '⑩ (iii) a recorded number that came round again (alive, another start) is not the recorded process: a person\'s press clears the silent mark — the row offers no Stop that does nothing — and that other process is never signalled', mk);
  ok(gateOf(mkr) && mkr.afterMark === true, '⑩ (iii) RED CONTROL (the number alone): the mark stays — the row keeps offering a Stop that does nothing', mkr);
  if (fr.formed) {
    ok(fr.state === 'failed' && /its namespace folder [^ ]+ could not be read \(EACCES\): what runs in it is not known, not proven, left/.test(fr.lastError), '⑩ (iv) a namespace folder that REFUSES its read (EACCES) is not «nothing stands»: the profile stays named, the row reads failed', fr.lastError);
    ok(gateOf(frr) && frr.state === 'stopped', '⑩ (iv) RED CONTROL (every failed read taken as an empty folder): the row reads stopped', frr && frr.state);
  } else console.log('  · ⑩ (iv) not formed here: this user still reads a folder of mode 000 (root) — judged nothing');
  ok(x6.daemonEnded && x6.xvfbStands === false, '⑩ (the round\'s should) a person\'s press on a not-live ephemeral ends its own daemon AND that daemon\'s own Xvfb (its child, read from the table before its end)', x6);
  ok(gateOf(x6r) && x6r.xvfbStands === true, '⑩ (the round\'s should) RED CONTROL (the own daemon alone): its Xvfb is left running', x6r);
}

}   // r10093: the heavy twin's guard ends here

console.log(`\n${fail ? '✗' : '✓'} ${KEEPER_SCENES ? 'test-browser-orphans-keeper' : 'test-browser-orphans'}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
