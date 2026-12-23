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
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice two (主开发 r12382): a group only through its record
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

// r16149 (d): WHAT IS IN NO VIEW, by a call of the views (a source pin alone held it): what a start keeps aside of a refused Stop (`standingWas`) reaches neither
// the page nor an agent; the process a row asks the person to end (`standingBy`: numbers, another VibeSpace's folder) reaches the page and no agent
function viewsOf(Kmod, tag) {
  const dataDir = path.join(ROOT, 'views-' + tag, 'data'), id = 'bp-000000e7', key = 'bk-000000e7'; fs.mkdirSync(dataDir, { recursive: true });
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id, label: 'Seen', dir: path.join(ROOT, 'prof-e7'), createdAt: NOW - 9 * H }], leases: [{ profileId: id, browserKey: key, at: NOW - H }],
    browsers: { [id]: { profileId: id, ns: `vs-${id}`, pid: null, starttime: null, state: 'failed', endedAt: NOW - H, lastError: 'the browser did not start', standing: true, standingBy: { what: 'elsewhere', folder: '/srv/other/data', procs: [{ pid: process.pid, starttime: F.procStart(process.pid) }] }, standingWas: { standingText: 'its browser survived' }, hostId: null, external: false } } }));
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([key]), install: false, log: { log() { }, warn() { }, error() { } }, now: () => NOW, tickMs: 3600e3, daemonTable: async () => [] });
  const page = (kk.list().browsers || {})[id] || null, agent = (((kk.statusFor(key) || {}).leases || []).find((l) => l.profileId === id) || {}).browser || null, says = (v) => (v ? { by: v.standingBy !== undefined, folder: JSON.stringify(v).includes('/srv/other/data'), aside: v.standingWas !== undefined } : null);
  const r = { kept: 'standingWas' in ((kk._reg().browsers || {})[id] || {}), page: says(page), agent: says(agent) }; kk.shutdown(); return r;
}
{
  const v = viewsOf(K, 'v'), want = JSON.stringify({ kept: true, page: { by: true, folder: true, aside: false }, agent: { by: false, folder: false, aside: false } });
  ok(JSON.stringify(v) === want, '⑤ r16149 (d) a row over a refused Stop: the page is handed the process to end, an agent is not, and what a start keeps aside of that Stop is in no view', v);
  const KVa = keeperCopy('view-hands-the-aside', [[', standingWas: undefined /*', ' /* RED */ /*']]), KVb = keeperCopy('agent-is-handed-the-number', [['    delete rest.standingBy;', '    /* RED */']]), va = KVa ? viewsOf(KVa, 'va') : null, vb = KVb ? viewsOf(KVb, 'vb') : null;
  ok(!!va && va.page.aside === true && va.agent.aside === true, '⑤ r16149 (d) RED CONTROL (not taken out of the view): the page and an agent are handed the start\'s own note', va);
  ok(!!vb && vb.agent.by === true && vb.agent.folder === true, '⑤ r16149 (d) RED CONTROL (not taken out of the agent\'s view): an agent is handed the numbers and the other folder', vb);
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
  ok(e.lines.length === 2 && gateOf(e.lines.some((l) => /\] bp-000000a8 ended at the update: .* \(daemon pid \d+: ended; marked by 2026-11-cloak-to-plugin\)/.test(l))) && verdictOf(e.lines.some((l) => /\] bp-000000b8 ended at the update: .*unproven/.test(l))), '⑧ ONE journal line per marked browser: why, the result, who marked it', e.lines);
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
  ok(u.lines.length === 2 && verdictOf(u.lines.some((l) => /\] bp-000000d8 ended at the update: its profile names a browser backend this version does not have .*marked by this version\)/.test(l))), '⑧b ONE journal line per record: why, the result, by whom', u.lines);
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
    const step = spawn('/bin/sleep', ['300'], { stdio: 'ignore', detached: true }); kids8.add(step.pid); const stepG = holdGroup(step);   // r12382: its group's record, in the spawn's own run
    await until8(() => String(F.procCmdline(step.pid) || '').includes('sleep'), 3000);
    const marker = path.join(tools, 'install-running.json');
    fs.writeFileSync(marker, JSON.stringify({ kind: 'retired-kind', spec: 'gone@1.0.0', step: 'package', pid: step.pid, starttime: proven ? F.procStart(step.pid) : null, startedAt: NOW, stepAt: NOW, prefix: tools }));
    const lines = [];
    const slot = BImod.createSlot({ dataDir: path.dirname(tools), installDir: tools, log: { log: (l) => lines.push(l), warn: (l) => lines.push(l) }, writeJsonAtomic: (f, o) => fs.writeFileSync(f, JSON.stringify(o)) });
    const re = slot.reattachInstall();
    if (proven) await until8(() => !F.pidAlive(step.pid), waitMs); else await new Promise((r) => setTimeout(r, 200));   // r10093 (c): the ONE nap kept — it proves a NON-ACTION (an unproven step is never ended): nothing happens, so there is no event to wait on
    const out = { re, alive: F.pidAlive(step.pid), marker: fs.existsSync(marker), busy: !!slot.installState.running, retired: typeof slot.retiredAtBoot === 'function' ? slot.retiredAtBoot() : null, lines: lines.slice() };
    if (stepG) endGroup(stepG, 'SIGKILL'); else { try { step.kill('SIGKILL'); } catch { /* gone */ } }   // r12382: by its record, never a number; no record (said): its own handle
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


// ═══ ⑪ row B-a2fc, DESIGN B (主开发 r11495, lane lg-vault-file): A DRIVER DAEMON THAT RUNS WITH THIS KEEPER'S OWN PLAIN FILE, IN A SESSION OF A
// PROFILE'S NAMESPACE THAT IS NOT THE PROFILE'S OWN SESSION, IS THE HUB'S TO END WHEN THAT PROFILE HAS NO LIVING BROWSER (C1–C13) ═══
console.log('— ⑪ row B-a2fc (design B): a lease\'s or a mediated session\'s driver daemon, judged by its profile\'s browser');
{
  const { mutantCopies } = await import('./mutant-copy.mjs');
  const { anchored } = await import('./scratch.mjs');
  const Js = JSON.stringify;
  const ME = { pid: process.pid, starttime: F.procStart(process.pid) };   // a browser that LIVES: this suite's own process (read, never signalled)
  const GONE_PID = 4194399;   // above the kernel's own bound for a process number (2^22): no process is it
  // ── PURE: the shape (C2, C3), the verdict's order (C5), the three states (C6) ──
  const PL = ['/k/browser-env/machine.json', '/real/k/browser-env/machine.json'];
  const shp = (env, chrome = []) => O.leaseShape({ env: { AGENT_BROWSER_DAEMON: '1', ...env }, chrome }, PL);
  const LE = { AGENT_BROWSER_CONFIG: PL[0], AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c1', AGENT_BROWSER_SESSION: 'vs-bk-000000d1' };
  ok(Js(shp(LE)) === Js({ profileId: 'bp-000000c1', namespace: 'vs-bp-000000c1', session: 'vs-bk-000000d1' })
    && Js(shp({ ...LE, AGENT_BROWSER_CONFIG: PL[1], AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c1-bk-000000d1' })) === Js({ profileId: 'bp-000000c1', namespace: 'vs-bp-000000c1-bk-000000d1', session: 'vs-bk-000000d1' })
    && shp({ ...LE, AGENT_BROWSER_SESSION: 'vs-bp-000000c1' }) === null && shp({ ...LE, AGENT_BROWSER_SESSION: '' }) === null
    && shp({ ...LE, AGENT_BROWSER_CONFIG: '/k/browser-env/machine-bp-000000c1.json' }) === null && shp({ ...LE, AGENT_BROWSER_CONFIG: '/other/browser-env/machine.json' }) === null
    && shp({ ...LE, AGENT_BROWSER_NAMESPACE: 'vs-bk-000000d1' }) === null && shp(LE, [{ pid: 7, starttime: 70 }]) === null,
    '⑪ C2 + C3 (pure): owned only with EXACTLY the keeper\'s plain file, a profile\'s namespace (or one with a browser handle) and a session that DIFFERS from it — a profile\'s own session, a marked file, another folder, an ephemeral\'s namespace, a daemon with a Chrome child: never');
  const V = (o) => O.leaseBVerdict(o).act;
  const I = { pid: 9201, starttime: 1201 };
  ok(V({ busy: true }) === 'skip' && V({ remote: true, ident: I }) === 'keep' && V({ live: true }) === 'keep' && V({ live: true, ident: I, tableStart: null }) === 'keep'
    && V({ live: true, ident: I, tableStart: 1201 }) === 'keep' && V({ live: true, ident: I, tableStart: undefined }) === 'ask' && V({ live: true, ident: I, tableStart: 9999 }) === 'ask'
    && V({ live: true, ident: I, tableStart: undefined, identity: 'same' }) === 'keep' && V({ live: true, ident: I, tableStart: undefined, identity: 'unknown' }) === 'keep'
    && V({ live: true, ident: I, tableStart: undefined, identity: 'gone' }) === 'candidate' && V({}) === 'candidate' && V({ ident: I, tableStart: 1201 }) === 'ask' && V({ ident: I, identity: 'same' }) === 'keep',
    '⑪ C5 (pure): busy ⇒ not judged; another machine ⇒ kept; a live record with no identity or an unread start ⇒ kept; its identity in the table, same start ⇒ kept; else the identity module is read: same or unknown ⇒ kept, gone ⇒ a candidate; no record ⇒ a candidate');
  ok(O.identityState('same') === 'same' && O.identityState('gone') === 'gone' && O.identityState('pid-recycled') === 'gone' && ['unknown', 'unknown-identity', 'zombie', undefined].every((x) => O.identityState(x) === 'unknown'),
    '⑪ C6 (pure): the three states — same; gone (or its number reused); unknown (a failed read, an identity that cannot be compared, a zombie) — never «gone» on a doubt');
  // ── THE KEEPER: a planted table, the ending seam, the identity seam, a fake clock (records STOPPED where the boot or the tick would read real ones) ──
  const prof = (n, label) => ({ id: `bp-000000c${n}`, label, dir: path.join(ROOT, 'prof-c' + n), createdAt: NOW - 9 * H });
  const stopped = (n, extra = {}) => ({ profileId: `bp-000000c${n}`, ns: `vs-bp-000000c${n}`, pid: GONE_PID, starttime: 4242, state: 'stopped', stoppedBy: 'idle', endedAt: NOW - H, hostId: null, external: false, ...extra });
  const scene = async (tag, { Kmod = K, endAs = () => 'ended', judge = null, browsers = {}, rowsOf, pre = null, runtime = null, keys = [], profiles = [], leases = [] } = {}) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-' + tag), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases, browsers,   // r11885 T3: + a scene's own leases (an ephemeral's: the boot retires one no lease carries)
      profiles: [prof(1, 'Ada work'), prof(2, 'Ben shop'), prof(3, 'Cy desk'), prof(4, 'Di lab'), prof(5, 'Ed home'), ...profiles] }));   // r11885 T3: + a scene's own profiles (an ephemeral's)
    const plain = path.join(cfg, 'machine.json');
    let rows = rowsOf(plain), clock = NOW;
    const ended = [], lines = [];
    const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
    const keeper = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(keys), install: false, log, now: () => clock,
      daemonTable: async () => rows, judgeIdentity: judge, socketDirBase: path.join(ROOT, 's'), ...(runtime ? { runtime } : {}),   // r11816: a start's leg hands its runtime's stand-in; every socket folder the suite's own
      endIdentity: async (pid, st, o) => { ended.push(`${pid}:${st}`); const r = endAs(`${pid}:${st}`, o); if (r !== 'survived' && r !== 'held') rows = rows.filter((x) => !(x.pid === pid && x.starttime === st)); return r; } });   // r11816 S4: the seam takes the end's ask (its first signal «sent», the ask before the second)
    if (pre) await pre(keeper);
    await keeper.boot();
    return { keeper, ended, lines, set rows(v) { rows = v; }, get rows() { return rows; }, tick: async (ms = 2 * MIN) => { clock += ms; await keeper.tick(); } };
  };
  const lease = (pid, st, n, extra = {}, plain) => dmn(pid, st, 2 * H, { AGENT_BROWSER_CONFIG: plain, AGENT_BROWSER_NAMESPACE: `vs-bp-000000c${n}`, AGENT_BROWSER_SESSION: `vs-bk-000000d${pid % 10}`, ...extra });
  // C10 + C5 + C2 + C3 + C8: THE MEASURED PILE planted at a start
  const pile = (plain) => [
    lease(9311, 3311, 2, {}, plain),                                                                           // c2: a stopped record with no identity ⇒ ended at the second census
    lease(9312, 3312, 9, {}, plain),                                                                           // c9: no record, no profile ⇒ ended at the second census
    lease(9313, 3313, 2, { AGENT_BROWSER_NAMESPACE: 'vs-bp-000000c2-bk-000000d3' }, plain),                    // c2's MEDIATED namespace ⇒ ended
    lease(9314, 3314, 2, { AGENT_BROWSER_SESSION: 'vs-bp-000000c2' }, plain),                                  // C2: a profile's OWN session (session = namespace) ⇒ reported, never signalled
    lease(9315, 3315, 2, {}, plain), { pid: 9316, ppid: 9315, starttime: 3316, argv: ['/opt/chrome/chrome'] }, // C3: a Chrome child ⇒ neither signalled
    lease(9317, 3317, 4, {}, plain),                                                                           // c4: a paired machine's record ⇒ kept
  ];
  const BR = { 'bp-000000c2': stopped(2), 'bp-000000c4': stopped(4, { hostId: 'pc-2', stoppedBy: 'user' }) };   // c4: a paired machine's (never asked: not an idle stop)
  const s1 = await scene('pile', { browsers: BR, rowsOf: pile });
  const atBoot = s1.ended.slice();
  await s1.tick();
  ok(atBoot.length === 0 && Js(s1.ended.slice().sort()) === Js(['9311:3311', '9312:3312', '9313:3313']),
    '⑪ C10 + C5 + C7: the measured pile planted at a start is KEPT at the boot\'s census (its first sighting) and ENDED at the next — a stopped record with no identity, no record at all, a mediated namespace of that profile', { atBoot, ended: s1.ended });
  ok(!s1.ended.some((x) => /^931[4567]:/.test(x)), '⑪ C2 + C3: a profile\'s OWN session (session = namespace, its Chrome gone), a daemon with a Chrome child, a paired machine\'s record: never signalled', s1.ended);
  // THE HELD LAW ON DESIGN B's ROAD (its restack on the law's follow, 主开发 r11524 / r11585): a lease daemon in the namespace of a HELD
  // profile is REPORTED through two censuses — never counted, never ended. Formed: the record read held at the start, the daemon in the
  // table. TWO WALLS stand before it (r11711's placing): the ask, and C5's own read (a record this hub did not prove — every held one,
  // ownRec — is «not this hub's to judge»): its RED takes away BOTH. Where the record IS this hub's own (a folder's KEPT HOLDER, a
  // RELEASED number) the ask stands ALONE: the second scene, its red the ask alone taken out
  const KHL = keeperCopy('lease-held-not-asked', [["    { const hh = heldFor({ profileId: lease.profileId, spare: true }); if (hh) { leaseCount.delete(id);", "    { const hh = null; if (hh) { leaseCount.delete(id);"], ["    if (heldNowL()) { out.reported.push({ pid: d.pid, why: 'set aside: its profile became held' }); return 0; }   // r11604 F1: asked again after the identity read\n", ''], ["remote: !!rec && (!isLocalRec(rec) || !ownRec(rec))", "remote: !!rec && !isLocalRec(rec)"]]);
  const KHLk = keeperCopy('lease-kept-not-asked', [["    { const hh = heldFor({ profileId: lease.profileId, spare: true }); if (hh) { leaseCount.delete(id);", "    { const hh = null; if (hh) { leaseCount.delete(id);"], ["    if (heldNowL()) { out.reported.push({ pid: d.pid, why: 'set aside: its profile became held' }); return 0; }   // r11604 F1: asked again after the identity read\n", '']]);
  const heldScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': { ...stopped(2), held: { why: 'a suite\'s hold', whose: 'unproven', other: null, at: NOW - H, state: 'ready' } } }, rowsOf: (plain) => [lease(9401, 3401, 2, {}, plain)] });
    const r = { held0: !!s.keeper.heldFor({ profileId: 'bp-000000c2' }), seen: s.rows.some((x) => x.pid === 9401) };
    await s.tick(); await s.tick();
    r.ended = s.ended.slice();
    try { s.keeper.shutdown(); } catch { }
    return r;
  };
  const sH = await heldScene(K, 'held-lease'), sHr = KHL ? await heldScene(KHL, 'held-lease-red') : null;
  ok(sH.held0 && sH.seen && sH.ended.length === 0, '⑪ + the held law: a lease daemon in a HELD profile\'s namespace (the record read held, the daemon in the table) is reported through two censuses — never ended', sH);
  ok(!!sHr && sHr.held0 && sHr.seen && sHr.ended.includes('9401:3401'), '⑪ RED CONTROL (the lease road with no ask of the judge AND C5 not reading ownRec — both walls taken away): the daemon in a held profile\'s namespace is ended at the second census', sHr);
  // r11753 (c): C5 ALONE — the ask taken away, C5 standing: a held record's lease daemon is STILL kept (a record this hub did not prove is
  // never its to judge). Its red is (a)'s: both walls taken away
  const sC5 = KHLk ? await heldScene(KHLk, 'held-lease-c5-alone') : null;
  ok(!!sC5 && sC5.held0 && sC5.seen && sC5.ended.length === 0, '⑪ C5 ALONE (the ask taken away, C5 standing): a HELD record\'s lease daemon is still kept through two censuses — not this hub\'s to judge (its red: both walls taken away, above)', sC5);
  const keptScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': stopped(2) }, rowsOf: (plain) => [lease(9402, 3402, 2, {}, plain)],
      pre: (k) => { k._lockKept().set('bp-000000c2', { pid: 9499, start: 3499, at: NOW, why: 'a suite\'s kept holder of its folder', whose: 'unproven', other: null, dir: null }); } });   // the keeper's own seam (the door that keeps one is test-hub-mark's)
    const r = { kept0: !!(s.keeper.heldFor({ profileId: 'bp-000000c2' }) || {}).kept, own: !(s.keeper._reg().browsers['bp-000000c2'] || {}).held, seen: s.rows.some((x) => x.pid === 9402) };
    await s.tick(); await s.tick();
    r.ended = s.ended.slice();
    try { s.keeper.shutdown(); } catch { }
    return r;
  };
  const sK = await keptScene(K, 'kept-lease'), sKr = KHLk ? await keptScene(KHLk, 'kept-lease-red') : null;
  ok(sK.kept0 && sK.own && sK.seen && sK.ended.length === 0, '⑪ + the held law, THE ASK ALONE: a lease daemon of a profile whose folder\'s holder is KEPT (the record its own, not held — no other wall) is reported through two censuses — never ended', sK);
  ok(!!sKr && sKr.kept0 && sKr.own && sKr.seen && sKr.ended.includes('9402:3402'), '⑪ RED CONTROL (the ask alone taken out): that lease daemon is ended at the second census', sKr);
  const lns = s1.lines.filter((l) => /the driver daemon pid 931[123] /.test(l));
  ok(lns.length === 3 && lns.every((l) => /of bp-000000c[29] \(namespace vs-bp-000000c[29](-bk-000000d3)? , ?session vs-bk-000000d[123]\)/.test(l.replace(', session', ' , session')) && !/Ben shop|Ada work|\//.test(l.replace(/namespace [^ ,]+/, '').replace(/session [^ )]+/, ''))),
    '⑪ C8: one journal line an end — the profile\'s id, the namespace, the session; never a label, never a path', lns);
  s1.keeper.shutdown();
  // C8: a survivor is LEFT — said once, not signalled again in this life of the hub; a daemon whose own start is unread: never signalled
  const s2 = await scene('left', { browsers: BR, rowsOf: (plain) => [lease(9321, 3321, 2, {}, plain), { ...lease(9322, 0, 2, {}, plain), starttime: null }], endAs: () => 'survived' });
  await s2.tick(); await s2.tick(); await s2.tick();
  const leftLines = s2.lines.filter((l) => /pid 9321 .*left, not signalled again/.test(l));
  ok(s2.ended.filter((x) => x === '9321:3321').length === 1 && leftLines.length === 1 && !s2.ended.some((x) => /^9322:/.test(x)),
    '⑪ C8: a daemon that does not end is LEFT, said once, not signalled again; one whose own start cannot be read is reported, never signalled', { ended: s2.ended, leftLines });
  s2.keeper.shutdown();
  // C6 + C5's exception: a stopped record's identity read again by the identity module (the seam answers what the module would)
  const withId = { 'bp-000000c2': stopped(2, { browser: { pid: 9399, starttime: 3399, dir: path.join(ROOT, 'prof-c2') } }) };
  const c6 = {};
  for (const ans of ['same', 'unknown', 'gone']) {
    const s = await scene('c6-' + ans, { browsers: withId, rowsOf: (plain) => [lease(9331, 3331, 2, {}, plain)], judge: () => ({ verdict: ans }) });
    await s.tick(); await s.tick(); c6[ans] = s.ended.slice(); s.keeper.shutdown();
  }
  ok(c6.same.length === 0 && c6.unknown.length === 0 && Js(c6.gone) === Js(['9331:3331']),
    '⑪ C6: its browser\'s row absent from the table while the identity module reads «same» — kept; reads «unknown» — kept (its count reset); reads gone — ended at the second census', c6);
  // C7: an UNREAD table between two censuses judges nothing and advances no count
  const s7 = await scene('unread', { browsers: BR, rowsOf: (plain) => [lease(9341, 3341, 2, {}, plain)] });
  const keep7 = s7.rows; const un = []; un.unread = true; s7.rows = un; await s7.tick();
  const afterUnread = s7.ended.length; s7.rows = keep7; await s7.tick();
  ok(afterUnread === 0 && Js(s7.ended) === Js(['9341:3341']), '⑪ C7: kept at the first census, NOTHING at an unread table between, ended at the next census that reads', { afterUnread, ended: s7.ended });
  s7.keeper.shutdown();
  // C4 + C11: the CURRENT identity, on both roads — the driver road's browser field, the attach road's own number and start
  const cur = await scene('current', { browsers: { 'bp-000000c3': stopped(3, { launch: 'attach', pid: 9351, starttime: 3351 }), 'bp-000000c5': stopped(5, { browser: { pid: 9352, starttime: 3352 } }) },
    rowsOf: (plain) => [lease(9361, 3361, 3, {}, plain), lease(9362, 3362, 5, {}, plain)], judge: (id) => ({ verdict: id && (id.pid === 9451 || id.pid === 9452) ? 'same' : 'gone' }) });
  const reg = cur.keeper._reg();
  reg.browsers['bp-000000c3'].pid = 9451; reg.browsers['bp-000000c5'].browser = { pid: 9452, starttime: 4452 };   // replaced in place: a new LIVING process on each road
  await cur.tick(); await cur.tick();
  ok(cur.ended.length === 0, '⑪ C4 + C11: a browser replaced in place is judged by the record\'s CURRENT identity — the attach road\'s own number, the driver road\'s browser field — and its lease daemons are kept across two censuses', cur.ended);
  cur.keeper.shutdown();
  // C13: AN UNPROVEN BROWSER IS NOT A GONE ONE ON THE RECORD — the keeper's own reap of a record's leftover browser (the boot runs it for a
  // record whose daemon is gone) meets a recorded browser whose number LIVES but is not provably the recorded one: today it clears the
  // identity; now the record keeps it, unproven, and the identity module's later read (the seam: «same», the browser lives) keeps its
  // leases. SAFE BY CONSTRUCTION: the recorded start is not that process's own, so the reap can never take its branch that signals.
  const c13 = (Kmod) => scene('c13-' + Math.random().toString(36).slice(2, 7), { Kmod, judge: () => ({ verdict: 'same' }),
    browsers: { 'bp-000000c1': stopped(1, { browser: { pid: ME.pid, starttime: Number(ME.starttime) + 1, dir: path.join(ROOT, 'no-such-folder-c1') } }) },
    rowsOf: (plain) => [lease(9371, 3371, 1, {}, plain)], pre: async (k) => { k.browserOf('bp-000000c1'); await k._reapOrphan('bp-000000c1', 'the leg'); } });
  if (ME.starttime != null) {
    const s13 = await c13(K); await s13.tick();
    const rec13 = s13.keeper._reg().browsers['bp-000000c1'] || {}, was = rec13.browserWas || null;
    ok(s13.ended.length === 0 && !rec13.browser && !!was && was.pid === ME.pid && was.verdict === 'unproven', '⑪ C13: a recorded browser whose number lives but is not provably the recorded one — the reap keeps its last identity with its verdict (unproven) instead of clearing it, and its lease daemon is kept across the start\'s census and the next', { ended: s13.ended, was });
    s13.keeper.shutdown();
  } else console.log('  · ⑪ C13 not formed here: no /proc to read this process\'s start');
  // ── 主开发 r11816 (design B's follow): THE MUST AND THE SMALLS ──
  // M1 — C13 AT A START: THE KEPT IDENTITY RIDES EVERY NEW RECORD. A stopped record whose last identity was kept «unproven» and whose browser
  // LIVES (this suite's own process, read by the REAL identity module — never signalled); a start of that profile builds its new record,
  // passes the folder's lock read (nobody holds the folder) and FAILS at its launch (the runtime's stand-in: nothing launched, no process
  // asked); its lease daemon (a table row, ended only through the suite's seam) is kept across the two censuses after it. FORMED: the
  // start built its new record (its reason on it, failed, its launch asked once), the daemon in the table at both censuses. RED: today's
  // two lines (the carry at both starts) taken away — ended at the second census
  const m1Scene = async (Kmod, tag) => {
    const launches = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), {
      info: async () => ({ ok: true, active: false, pid: null, raw: { code: 0 } }),
      launch: async (ns) => { launches.push(ns); return { ok: false, code: 1, stdout: '', stderr: 'a stand-in launch', error: 'a stand-in launch' }; } });
    const s = await scene(tag, { Kmod, runtime, browsers: { 'bp-000000c1': stopped(1, { browserWas: { pid: ME.pid, starttime: ME.starttime, verdict: 'unproven', at: NOW - H } }) },
      rowsOf: (plain) => [lease(9471, 3471, 1, {}, plain)] });
    const r = { before: ((s.keeper._reg().browsers['bp-000000c1'] || {}).browserWas || {}).pid === ME.pid };
    try { await s.keeper.start('bp-000000c1', { why: 'a suite start' }); r.code = 'started'; } catch (e) { r.code = (e && e.code) || 'thrown'; }
    const rec = s.keeper._reg().browsers['bp-000000c1'] || {};
    Object.assign(r, { launches: launches.length, state: rec.state, startedBy: rec.startedBy, was: rec.browserWas || null });
    r.seen1 = s.rows.some((x) => x.pid === 9471); await s.tick(); r.seen2 = s.rows.some((x) => x.pid === 9471); await s.tick();
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  if (ME.starttime != null) {
    const KM1 = keeperCopy('kept-identity-not-carried', [['      carryKept(prev, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', ''], ['      carryKept(prevRec, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', '']]);
    const m1 = await m1Scene(K, 'm1'), m1r = KM1 ? await m1Scene(KM1, 'm1-red') : null;
    const formed = (x) => !!x && x.before && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.startedBy === 'a suite start' && x.seen1;
    ok(formed(m1) && m1.seen2 && m1.ended.length === 0 && !!m1.was && m1.was.pid === ME.pid, '⑪ r11816 M1 (C13 at a start): a stopped record whose kept «unproven» identity LIVES — a start that fails at its launch builds a new record that carries that identity, and its lease daemon is kept across the two censuses after it', m1);
    ok(formed(m1r) && !m1r.was && m1r.ended.includes('9471:3471'), '⑪ RED CONTROL (r11816 M1: today\'s two lines — the carry at both starts — taken away): the failed start\'s new record knows no browser, and the lease daemon of a browser that LIVES is ended at the second census', m1r);
  } else console.log('  · ⑪ r11816 M1 not formed here: no /proc to read this process\'s start');
  {
    const ks1 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const sites = (ks1.match(/^\s+reg\.browsers\[profileId\] = rec;$/gm) || []).length, carries = (ks1.match(/^\s+carryKept\((prev|prevRec), rec\);/gm) || []).length;
    ok(sites === 2 && carries === 2, '⑪ r11816 M1: each place a start builds a new record (the named start, driven above; the ephemeral start) carries the kept identity', { sites, carries });
  }
  // S1 — THE JOURNAL NEVER CARRIES A PATH: a lease daemon whose session variable is a path over two lines is ended with «session ?»; the
  // hub's own session shapes are printed
  const orphansAt = (name, from, to) => { const t0 = editAnchor(fs.readFileSync(path.join(SRCDIR, 'browser-orphans.js'), 'utf8'), from, to, 'src/browser-orphans.js'); const f = path.join(ROOT, `orphans-a2fcf-${name}.js`); fs.writeFileSync(f, /require\((['"])\.\.?\//.test(t0) ? absReq(t0, SRCDIR) : t0); return f; };
  const sjScene = async (Kmod, tag) => {
    const sj = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9481, 3481, 2, { AGENT_BROWSER_SESSION: '/srv/a-folder/x\nline two' }, plain), lease(9482, 3482, 2, { AGENT_BROWSER_SESSION: 'vs-hu-0000000a' }, plain)] });
    await sj.tick(); sj.keeper.shutdown();
    return { ended: sj.ended.slice(), l1: sj.lines.find((l) => /the driver daemon pid 9481 /.test(l)) || '', l2: sj.lines.find((l) => /the driver daemon pid 9482 /.test(l)) || '' };
  };
  const KS1 = keeperCopy('session-unchecked', [], orphansAt('session-unchecked', "  const s = typeof session === 'string' && LEASE_SESSION_RE.test(session) ? session : '?';", "  const s = session || '?';"));
  const j1 = await sjScene(K, 's1-session'), j1r = await sjScene(KS1, 's1-session-red');
  ok(j1.ended.includes('9481:3481') && /session \?\)/.test(j1.l1) && !/\/srv|line two/.test(j1.l1) && /session vs-hu-0000000a\)/.test(j1.l2), '⑪ r11816 S1: the journal prints a lease daemon\'s session only in the hub\'s own shapes — a path over two lines reads «?»', j1);
  ok(j1r.ended.includes('9481:3481') && /\/srv\/a-folder/.test(j1r.l1), '⑪ RED CONTROL (r11816 S1: the session printed unchecked, as at the tip): the path reaches the journal', j1r);
  // ── 主开发 r11885 (the follow's SHORT round): T1 to T3 ──
  // T2 + T3: a start that fails at its launch (the runtime's stand-in) over a stopped record; its lease daemon kept across the next two
  // censuses. T2 — carryKept's FIRST branch: the previous record's browser field, and the attach road's own number and start, set after
  // the boot (its reap never reads them), carried as «carried»; numbers no process can hold (above the kernel's bound), read through the
  // identity seam («same» for them): nothing real is named, nothing can be signalled. T3 — the EPHEMERAL start driven once: a stopped
  // ephemeral record whose kept «unproven» identity LIVES (this suite's own process, the REAL identity module, never signalled).
  // RED for both: today's two lines (the carry at both starts) taken away — ended
  const startScene = async (Kmod, tag, { profileId, prevRec, rowPid, row, mid = null, judge = null, eph = null }) => {
    const launches = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), {
      info: async () => ({ ok: true, active: false, pid: null, raw: { code: 0 } }),
      launch: async (ns) => { launches.push(ns); return { ok: false, code: 1, stdout: '', stderr: 'a stand-in launch', error: 'a stand-in launch' }; } });
    const s = await scene(tag, { Kmod, runtime, judge, keys: eph ? [eph.key] : [], profiles: eph ? [eph.profile] : [], leases: eph ? [eph.lease] : [], browsers: { [profileId]: prevRec }, rowsOf: (plain) => [row(plain)] });
    if (mid) mid(s.keeper._reg().browsers[profileId]);   // after the boot, before the start
    const r = { startsBefore: (s.keeper._reg().browsers[profileId] || {}).starts || 0 };
    try {
      if (eph) await s.keeper.ensureEphemeral({ browserKey: eph.key, sessionId: 'sess-' + tag, envPairs: eph.pairs, sessionName: tag });
      else await s.keeper.start(profileId, { why: 'a suite start' });
      r.code = 'started';
    } catch (e) { r.code = (e && e.code) || 'thrown'; }
    const rec = s.keeper._reg().browsers[profileId] || {};
    Object.assign(r, { launches: launches.length, state: rec.state, startedBy: rec.startedBy || null, starts: rec.starts || 0, was: rec.browserWas || null });
    r.seen1 = s.rows.some((x) => x.pid === rowPid); await s.tick(); r.seen2 = s.rows.some((x) => x.pid === rowPid); await s.tick();
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const KC = keeperCopy('kept-identity-not-carried-t', [['      carryKept(prev, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', ''], ['      carryKept(prevRec, rec);   // 主开发 r11816 M1: the kept identity rides the new record (C13)\n', '']]);
  const NEVER = (i) => ({ verdict: i && (i.pid === 4194391 || i.pid === 4194392) ? 'same' : 'gone' });   // the seam: «same» only for the two numbers no process can hold
  const t2Field = { profileId: 'bp-000000c1', prevRec: stopped(1), rowPid: 9551, row: (plain) => lease(9551, 3551, 1, {}, plain), judge: NEVER, mid: (rec) => { rec.browser = { pid: 4194391, starttime: 4391 }; } };
  const t2Attach = { profileId: 'bp-000000c1', prevRec: stopped(1), rowPid: 9552, row: (plain) => lease(9552, 3552, 1, {}, plain), judge: NEVER, mid: (rec) => { rec.launch = 'attach'; rec.pid = 4194392; rec.starttime = 4392; } };
  const t2f = await startScene(K, 't2-field', t2Field), t2a = await startScene(K, 't2-attach', t2Attach);
  const t2fr = KC ? await startScene(KC, 't2-field-red', t2Field) : null, t2ar = KC ? await startScene(KC, 't2-attach-red', t2Attach) : null;
  const formedN = (x) => !!x && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.startedBy === 'a suite start' && x.seen1;
  ok(formedN(t2f) && t2f.seen2 && t2f.ended.length === 0 && !!t2f.was && t2f.was.pid === 4194391 && t2f.was.verdict === 'carried'
    && formedN(t2a) && t2a.seen2 && t2a.ended.length === 0 && !!t2a.was && t2a.was.pid === 4194392 && t2a.was.verdict === 'carried',
    '⑪ r11885 T2 (carryKept\'s first branch): a previous record\'s browser field, and the attach road\'s own number and start, ride the failed start\'s new record as «carried» — its lease daemon kept across the two censuses after it', { t2f, t2a });
  ok(formedN(t2fr) && !t2fr.was && t2fr.ended.includes('9551:3551') && formedN(t2ar) && !t2ar.was && t2ar.ended.includes('9552:3552'),
    '⑪ RED CONTROL (r11885 T2: the carry at both starts taken away): the new record knows no browser and the lease daemon is ended', { t2fr, t2ar });
  if (ME.starttime != null) {
    const BP = require('../src/browser-profiles.js');
    const KEY = 'bk-000000e9', pairs = BP.browserEnvFor({ browserKey: KEY, variant: BP.VARIANTS.N, idleMs: 600000 });
    const t3 = { profileId: 'bp-000000c9', rowPid: 9591, row: (plain) => lease(9591, 3591, 9, {}, plain),
      prevRec: { ...stopped(9), ephemeral: true, envPairs: pairs, starts: 1, browserWas: { pid: ME.pid, starttime: ME.starttime, verdict: 'unproven', at: NOW - H } },
      eph: { key: KEY, pairs, profile: { id: 'bp-000000c9', label: 'Its own e9', ephemeral: true, owner: { kind: 'conversation', id: KEY }, dir: null, createdAt: NOW - H },
        lease: { profileId: 'bp-000000c9', browserKey: KEY, sessionId: 'sess-t3-eph', targetId: null, since: NOW - H, input: 'agent', viewers: 0, carrierLostAt: null, alias: 'ephemeral' } } };   // its conversation's own lease: the boot keeps a carried ephemeral
    const e3 = await startScene(K, 't3-eph', t3), e3r = KC ? await startScene(KC, 't3-eph-red', t3) : null;
    const formedE = (x) => !!x && x.startsBefore === 1 && x.code !== 'started' && x.launches === 1 && x.state === 'failed' && x.starts === 2 && x.seen1;   // the PLANTED record stood the boot (its one start) and the start built ITS new record
    ok(formedE(e3) && e3.seen2 && e3.ended.length === 0 && !!e3.was && e3.was.pid === ME.pid, '⑪ r11885 T3 (the ephemeral start driven): a stopped ephemeral record whose kept «unproven» identity LIVES — its start fails at its launch, the new record carries that identity, and the lease daemon is kept across the two censuses after it', e3);
    ok(formedE(e3r) && !e3r.was && e3r.ended.includes('9591:3591'), '⑪ RED CONTROL (r11885 T3: the carry at both starts taken away): the ephemeral start\'s new record knows no browser, and the lease daemon of a browser that LIVES is ended at the second census', e3r);
  } else console.log('  · ⑪ r11885 T3 not formed here: no /proc to read this process\'s start');
  // T1 — K1 AS BUILT: an EXTERNAL profile's record (it attaches to the person's own Chrome) is never local — its lease daemon is kept at
  // every census while the record stands, stopped too, its reason «not this hub's to judge», never a candidate. RED: the order r11816
  // S6(b) described (a record that is not live judged before the remote clause) — ended at the second census
  const extScene = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c3': stopped(3, { external: true }) }, rowsOf: (plain) => [lease(9531, 3531, 3, {}, plain)] });
    const r = { formed: s.rows.some((x) => x.pid === 9531) && !!(s.keeper._reg().browsers['bp-000000c3'] || {}).external && (s.keeper._reg().browsers['bp-000000c3'] || {}).state === 'stopped' };
    const why = (c) => ((c && c.kept) || []).filter((x) => x.pid === 9531).map((x) => x.why).join(' | ');
    const c2 = await s.keeper.orphanCensus('a suite', NOW + 5 * MIN, { force: true }); r.kept2 = why(c2);
    const c3 = await s.keeper.orphanCensus('a suite', NOW + 10 * MIN, { force: true }); r.kept3 = why(c3);
    r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const KX = keeperCopy('external-not-live-first', [], orphansAt('external-not-live-first', "  if (remote) return { act: 'keep',", "  if (remote && live) return { act: 'keep',"));
  const x1 = await extScene(K, 't1-external'), x1r = await extScene(KX, 't1-external-red');
  ok(x1.formed && /not this hub's to judge/.test(x1.kept2) && /not this hub's to judge/.test(x1.kept3) && !/candidate/.test(x1.kept2 + x1.kept3) && x1.ended.length === 0,
    '⑪ r11885 T1 (K1 as built): a STOPPED external record\'s lease daemon is kept at every census, «not this hub\'s to judge», never a candidate, never ended', x1);
  ok(x1r.formed && x1r.ended.includes('9531:3531'), '⑪ RED CONTROL (r11885 T1: a record that is not live judged before the remote clause, as r11816 S6(b) read C5): the stopped external record\'s lease daemon is ended at the second census', x1r);
  // S2 — C7 AS RULED: (a) a candidate whose REASON changes between two censuses starts again at one; (b) a census the daemon does not reach
  // the lease judgement at (a Chrome child in the table for that census: C3) resets its count
  const s2a = async (Kmod, tag) => {
    const asked = [];
    const s = await scene(tag, { Kmod, browsers: { 'bp-000000c2': stopped(2, { browser: { pid: 9499, starttime: 3499 } }) }, rowsOf: (plain) => [lease(9491, 3491, 2, {}, plain)], judge: (i) => { asked.push(i && i.pid); return { verdict: 'gone' }; } });
    const r = { formed: asked[0] === 9499 && s.rows.some((x) => x.pid === 9491) };   // the boot's census: a candidate by its recorded identity (count one)
    const rec = s.keeper._reg().browsers['bp-000000c2']; delete rec.browser; delete rec.browserWas;   // its identity goes: the next census's reason differs
    await s.tick(); r.after1 = s.ended.slice(); await s.tick(); r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const s2b = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9492, 3492, 2, {}, plain)] });
    const base = s.rows; s.rows = [...base, { pid: 9493, ppid: 9492, starttime: 3493, argv: ['/opt/chrome/chrome'] }];
    await s.tick(); const r = { atChild: s.ended.slice(), formed: base.some((x) => x.pid === 9492) };
    s.rows = base; await s.tick(); r.after1 = s.ended.slice(); await s.tick(); r.ended = s.ended.slice(); s.keeper.shutdown(); return r;
  };
  const a2 = await s2a(K, 's2a'), b2 = await s2b(K, 's2b');
  ok(a2.formed && a2.after1.length === 0 && a2.ended.includes('9491:3491'), '⑪ r11816 S2 (a): a candidate whose reason changes between two censuses (gone by its recorded identity, then no living browser) starts again at one — ended at the second census of its new reason', a2);
  ok(b2.formed && b2.atChild.length === 0 && b2.after1.length === 0 && b2.ended.includes('9492:3492'), '⑪ r11816 S2 (b): a census the daemon does not reach the lease judgement at (a Chrome child for that census) resets its count — ended two censuses after it', b2);
  const S2A = keeperCopy('reason-not-read', [['    const c0 = leaseCount.get(id), n = (c0 && c0.why === v.why ? c0.n : 0) + 1;', '    const c0 = leaseCount.get(id), n = (c0 ? c0.n : 0) + 1;']]);
  const S2B = keeperCopy('count-kept-unjudged', [['if (!leaseJudged.has(k)) leaseCount.delete(k);', 'if (!present.has(k)) leaseCount.delete(k);']]);   // stale-pins: kept — the red's planted form is the line this follow replaced
  const a2r = S2A ? await s2a(S2A, 's2a-red') : null, b2r = S2B ? await s2b(S2B, 's2b-red') : null;
  ok(!!a2r && a2r.formed && a2r.after1.includes('9491:3491'), '⑪ RED CONTROL (r11816 S2 (a): the count carried across a changed reason, as at the tip): ended at the census its reason changed', a2r);
  ok(!!b2r && b2r.formed && b2r.atChild.length === 0 && b2r.after1.includes('9492:3492'), '⑪ RED CONTROL (r11816 S2 (b): a count kept while its daemon is present, as at the tip): ended at the first census after the one it did not reach', b2r);
  // S4 — THE ASK BEFORE THE SECOND SIGNAL: the seam «sends» the first signal, then the profile starts (busy) or shows a living browser it did
  // not show at the judgement — the ask answers «not now»: no plain end line, the daemon reported; a control where nothing changes ends
  const s4 = async (Kmod, tag, mid) => {
    let k = null; const asks = [];
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9501, 3501, 2, {}, plain)],
      endAs: (id, o) => { if (mid) mid(k); const a = !!(o && typeof o.heldNow === 'function' && o.heldNow()); asks.push(a); return a ? 'held' : 'ended'; } });
    k = s.keeper; await s.tick();
    const r = { asks, signalled: s.ended.slice(), endLine: s.lines.some((l) => /the driver daemon pid 9501 .* — ended$/.test(l.replace(/ \(seen by [^)]*\)$/, ''))), stands: s.rows.some((x) => x.pid === 9501) };
    k._starting().delete('bp-000000c2'); s.keeper.shutdown(); return r;
  };
  const busy = (k) => { k._starting().set('bp-000000c2', Promise.resolve(null)); };
  const fresh = (k) => { k._reg().browsers['bp-000000c2'] = { ...stopped(2), state: 'ready', pid: 9502, starttime: 3502, browser: { pid: 9503, starttime: 3503 } }; };   // a NEW identity (no process is it: only compared)
  const S4R = keeperCopy('second-ask-held-only', [['    const result = await end(d.pid, d.starttime, { heldNow: notNowL });', '    const result = await end(d.pid, d.starttime, { heldNow: heldNowL });']]);
  const s4b = await s4(K, 's4-busy', busy), s4f = await s4(K, 's4-fresh', fresh), s4c = await s4(K, 's4-none', null);
  const s4br = S4R ? await s4(S4R, 's4-busy-red', busy) : null, s4fr = S4R ? await s4(S4R, 's4-fresh-red', fresh) : null;
  const askedOnce = (x) => !!x && Js(x.signalled) === Js(['9501:3501']) && x.asks.length === 1;   // formed: the end began (its first signal «sent») and asked once
  ok(askedOnce(s4b) && s4b.asks[0] === true && !s4b.endLine && s4b.stands && askedOnce(s4f) && s4f.asks[0] === true && !s4f.endLine && askedOnce(s4c) && s4c.asks[0] === false && s4c.endLine,
    '⑪ r11816 S4: the ask before the second signal answers «not now» when the profile is being started, or shows a living browser it did not show at the judgement — not signalled further, no end line; with nothing changed it ends', { s4b, s4f, s4c });
  ok(askedOnce(s4br) && s4br.asks[0] === false && s4br.endLine && askedOnce(s4fr) && s4fr.asks[0] === false && s4fr.endLine, '⑪ RED CONTROL (r11816 S4: the held ask alone, as at the tip): a start begun, or a living browser shown, inside the grace — the second signal goes on and the end is journaled', { s4br, s4fr });
  // S5 — WHAT THE JOURNAL SAYS IS TRUE: a ladder that answered «gone» or «unproven» signalled nothing — NOT SIGNALLED, never the plain end line
  const s5 = async (Kmod, tag) => {
    const s = await scene(tag, { Kmod, browsers: BR, rowsOf: (plain) => [lease(9511, 3511, 2, {}, plain), lease(9512, 3512, 2, {}, plain)], endAs: (id) => (id === '9511:3511' ? 'gone' : 'unproven') });
    await s.tick(); s.keeper.shutdown();
    const of = (pid) => s.lines.find((l) => new RegExp(`the driver daemon pid ${pid} `).test(l)) || '';
    return { asked: s.ended.slice().sort(), g: of(9511), u: of(9512) };
  };
  const s5r0 = await s5(K, 's5');
  ok(Js(s5r0.asked) === Js(['9511:3511', '9512:3512']) && /NOT SIGNALLED: its number was gone when its end came/.test(s5r0.g) && /NOT SIGNALLED: its number was no longer that process/.test(s5r0.u) && !/ — (gone|unproven) \(seen by/.test(s5r0.g + s5r0.u),
    '⑪ r11816 S5: an end whose ladder answered «gone» or «unproven» is journaled NOT SIGNALLED, never by the plain end line', s5r0);
  const S5R = keeperCopy('plain-line-unsignalled', [["    if (result === 'gone' || result === 'unproven') {", '    if (false) {']]);
  const s5r1 = S5R ? await s5(S5R, 's5-red') : null;
  ok(!!s5r1 && Js(s5r1.asked) === Js(['9511:3511', '9512:3512']) && / — gone \(seen by/.test(s5r1.g) && !/NOT SIGNALLED/.test(s5r1.g + s5r1.u), '⑪ RED CONTROL (r11816 S5: as at the tip): a ladder that signalled nothing reads as a plain end', s5r1);
  // S3 — THE THIRD MEDIATED CALL: the current-tab read of a MEDIATED lease (the vault fill's road) names its namespace and session — the
  // plain file the session's other calls name (read from what the runtime is handed); RED: the tip's form (no namespace) names another file
  const s3 = async (Kmod, tag) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-' + tag); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
    const BK = 'bk-000000d7', GURL = 'ws://127.0.0.1:9/m/' + 'a'.repeat(32) + '/devtools/browser';
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [{ profileId: 'bp-000000c7', browserKey: BK, at: NOW }], profiles: [{ ...prof(7, 'Gil desk'), sharing: 'instance' }],
      browsers: { 'bp-000000c7': { profileId: 'bp-000000c7', ns: 'vs-bp-000000c7', pid: 9700, starttime: 1700, state: 'ready', hostId: null, external: false, cdpUrl: 'ws://127.0.0.1:9/devtools/browser/x' } } }));
    const calls = [];
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    const runtime = Object.assign(Object.create(rt0), { exec: async (ns, argv, opts) => { calls.push({ ns, argv, opts }); return { ok: true, json: { data: { tabs: [{ targetId: 'A1'.repeat(16), active: true }] } } }; } });
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([BK]), install: false, log: { log() { }, warn() { }, error() { } },
      runtime, mediator: { available: () => true, urlFor: () => GURL }, daemonTable: async () => [], endIdentity: async () => 'ended', socketDirBase: path.join(ROOT, 's') });
    const ans = await k.currentTabOf({ profileId: 'bp-000000c7', browserKey: BK });
    const c = calls.find((x) => Array.isArray(x.argv) && x.argv.join(' ') === 'tab list --json') || null;
    const ex = (c && c.opts && c.opts.extraEnv) || {};
    k.shutdown();
    return { ok: !!ans && ans.ok === true, read: !!c, ns: c ? c.ns : null, session: c && c.opts ? c.opts.session || null : null, cdp: ex.AGENT_BROWSER_CDP === GURL, file: path.basename(ex.AGENT_BROWSER_CONFIG || '') };
  };
  const S3R = keeperCopy('current-tab-no-namespace', [["      o = { extraEnv: env, session: env.AGENT_BROWSER_SESSION || B.sessionNameFor(bk) }; ns = env.AGENT_BROWSER_NAMESPACE || M.mediatedNamespace(p.id, bk);", '      o = { extraEnv: env }; ns = null;']]);   // stale-pins: kept — the red's planted form is the line this follow replaced
  const t3 = await s3(K, 's3'), t3r = S3R ? await s3(S3R, 's3-red') : null;
  ok(t3.ok && t3.read && t3.cdp && t3.ns === 'vs-bp-000000c7-bk-000000d7' && t3.session === 'vs-bk-000000d7' && t3.file === 'machine.json', '⑪ r11816 S3: the current-tab read of a mediated lease names its namespace and session — the plain file its other calls name', t3);
  ok(!!t3r && t3r.ok && t3r.read && t3r.cdp && t3r.file !== 'machine.json', '⑪ RED CONTROL (r11816 S3: the tip\'s form, no namespace): that read names another file', t3r);
  // C9 ON THE REAL TIMER: armed after a start with no live browser and one owned daemon; stopped once it has ended
  const timerScene = async (Kmod) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-timer-' + Math.random().toString(36).slice(2, 7)), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], browsers: BR, profiles: [prof(2, 'Ben shop'), prof(4, 'Di lab')] }));
    let rows = [lease(9381, 3381, 2, {}, path.join(cfg, 'machine.json'))]; const ended = [];
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } },
      tickMs: 40, orphanScanMs: 60, daemonTable: async () => rows, endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((x) => x.pid !== pid); return 'ended'; } });
    await k.boot();
    const armed = k._tickArmed();
    const t0 = Date.now(), bound = armed ? 3000 : 400; while (Date.now() - t0 < bound && (k._tickArmed() || !ended.length)) await new Promise((r) => setTimeout(r, 30));   // a timer never armed: a short look proves it
    const out = { armed, ended: ended.slice(), stoppedAfter: !k._tickArmed() };
    k.shutdown(); return out;
  };
  const tm = await timerScene(K);
  // r11497: NOT READ IS NEVER EMPTY FOR THE WATCH — one owned daemon seen once, then a census whose table is unread, then a read one
  const unreadTimer = async (Kmod) => {
    const dataDir = path.join(ROOT, 'data-a2fcb-utimer-' + Math.random().toString(36).slice(2, 7)), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], browsers: BR, profiles: [prof(2, 'Ben shop'), prof(4, 'Di lab')] }));
    let rows = [lease(9391, 3391, 2, {}, path.join(cfg, 'machine.json'))], calls = 0; const ended = [];
    const k = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } },
      tickMs: 40, orphanScanMs: 60, daemonTable: async () => { calls++; if (calls === 2) { const u = []; u.unread = true; return u; } return rows; },
      endIdentity: async (pid, st) => { ended.push(`${pid}:${st}`); rows = rows.filter((x) => x.pid !== pid); return 'ended'; } });
    await k.boot();
    const t0 = Date.now(); while (Date.now() - t0 < 3000 && (k._tickArmed() || !ended.length) && !(calls >= 2 && !k._tickArmed())) await new Promise((r) => setTimeout(r, 30));
    const out = { calls, ended: ended.slice(), stoppedAfter: !k._tickArmed() };
    k.shutdown(); return out;
  };
  const ut = await unreadTimer(K);
  ok(ut.calls >= 3 && Js(ut.ended) === Js(['9391:3391']) && ut.stoppedAfter === true, '⑪ C9 + C7 (r11497, the real timer): the timer stays armed across a census whose table is UNREAD (the watch keeps its count) and the daemon is ended at the next census that reads', ut);
  ok(tm.armed === true && Js(tm.ended) === Js(['9381:3381']) && tm.stoppedAfter === true, '⑪ C9 (the real timer, a small tick): armed after a start with no live browser and one owned daemon; that daemon ended at its second census; the timer stopped once it had ended', tm);
  // C1: NOTHING A LEASE OR A MEDIATED SESSION IS HANDED CHANGES — the plain file on the keeper's call and on /resolve, whatever the browser's identity
  {
    const dataDir = path.join(ROOT, 'data-a2fcb-c1'); fs.mkdirSync(path.join(dataDir, 'browser-env'), { recursive: true });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], profiles: [prof(1, 'Ada work')],
      browsers: { 'bp-000000c1': { profileId: 'bp-000000c1', ns: 'vs-bp-000000c1', pid: 9200, starttime: 1200, state: 'ready', hostId: null, external: false, browser: { pid: 9201, starttime: 1201 } } } }));
    const kc = K.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, daemonTable: async () => [], endIdentity: async () => 'ended' });
    kc.browserOf('bp-000000c1');   // loads the registry (no boot)
    const pairs = (ns, s) => [`AGENT_BROWSER_NAMESPACE=${ns}`, `AGENT_BROWSER_SESSION=${s}`];
    const files = () => [kc.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}), kc.configForCall('vs-bp-000000c1-bk-000000d1', 'vs-bk-000000d1', {}),
      kc.configFileFor({ ephemeral: false, pairs: pairs('vs-bp-000000c1', 'vs-bk-000000d1') }), kc.configFileFor({ ephemeral: false, pairs: pairs('vs-bp-000000c1-bk-000000d1', 'vs-bk-000000d1') })];
    const before = files(); kc._reg().browsers['bp-000000c1'].browser = { pid: 9301, starttime: 1301 }; const after = files();
    const ksrc0 = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    ok(before.every((f) => path.basename(f || '') === 'machine.json') && Js(after) === Js(before) && /const attachOpts = [\s\S]{0,900}?const file = machineConfigFile\('machine'\);/.test(ksrc0),
      '⑪ C1: a lease call and a mediated call name the PLAIN file on the keeper\'s road and on /resolve, the same before and after the browser\'s identity changes; the attach road\'s options name it too', { before, after });
    // r11495's should: the two mediated calls that named no namespace now name theirs — with none, the call names the ephemeral\'s file
    const medNs = 'vs-bp-000000c1-bk-000000d1', medEnv = { AGENT_BROWSER_SESSION: 'vs-bk-000000d1', AGENT_BROWSER_NAMESPACE: medNs };
    const twoCalls = [ksrc0.includes("x = await rt.exec(me.AGENT_BROWSER_NAMESPACE || M.mediatedNamespace(p.id, bk), [...(r.pinTab ? ['--pin-tab'] : []), 'open', url]"), ksrc0.includes("rt.exec(M.mediatedNamespace(p.id, browserKey), [...(pinTab ? ['--pin-tab'] : []), 'tab', 'new']")].filter(Boolean).length;
    ok(path.basename(kc.configForCall(medNs, 'vs-bk-000000d1', medEnv) || '') === 'machine.json' && path.basename(kc.configForCall(null, 'vs-bk-000000d1', medEnv) || '') !== 'machine.json' && twoCalls === 2,
      '⑪ the round\'s should: the resume\'s open and the tab rebind of a MEDIATED session name its namespace and session — the plain file its other calls name (with no namespace, the ephemeral\'s file)', { twoCalls });
    kc.shutdown();
  }
  // THE REDS, each a copy with one piece taken out
  const MK = mutantCopies('orphans-a2fcb', REPO);
  try {
    const osrc = fs.readFileSync(path.join(REPO, 'src/browser-orphans.js'), 'utf8');
    const OS = MK.load('src/browser-orphans.js', anchored(osrc, "  if (!m || !session || session === namespace) return null;", "  if (!m || !session) return null;", 'own-session-owned'), 'own-session-owned');
    ok(OS.leaseShape({ env: { ...LE, AGENT_BROWSER_SESSION: 'vs-bp-000000c1' }, chrome: [] }, PL) !== null, 'RED (C2: the session-differs test taken out): a profile\'s OWN session daemon is owned — the C2 legs above would be red');
    const OC = MK.load('src/browser-orphans.js', anchored(osrc, "  if (!d || !d.env || (Array.isArray(d.chrome) && d.chrome.length)) return null;", "  if (!d || !d.env) return null;", 'chrome-child-owned'), 'chrome-child-owned');
    ok(OC.leaseShape({ env: LE, chrome: [{ pid: 7, starttime: 70 }] }, PL) !== null, 'RED (C3: the Chrome-child test taken out): a daemon with its own Chrome is owned — the C3 leg above would be red');
    const OT = MK.load('src/browser-orphans.js', anchored(osrc, "  return 'unknown';\n}", "  return 'gone';\n}", 'two-state'), 'two-state');
    ok(OT.leaseBVerdict({ live: true, ident: I, tableStart: undefined, identity: OT.identityState('unknown') }).act === 'candidate', 'RED (C6: the two-state read, «unknown» read as gone): a living browser\'s daemon becomes a candidate — the C6 legs above would be red');
    const OL = MK.load('src/browser-orphans.js', anchored(osrc, "  if (live && !has) return { act: 'keep', why: \"its profile's live browser has no recorded identity\", watch: false };\n", '', 'live-no-identity'), 'live-no-identity');
    ok(OL.leaseBVerdict({ live: true }).act === 'candidate', 'RED (C5: the live record with no recorded identity no longer kept): it becomes a candidate — the C5 order leg above would be red');
    const ksrc = fs.readFileSync(path.join(REPO, 'src/server/browser-keeper.js'), 'utf8');
    const ONE = MK.load('src/server/browser-keeper.js', anchored(ksrc, '    if (n < 2) { leaseCount.set(id, { n, why: v.why });', '    if (n < 1) { leaseCount.set(id, { n, why: v.why });', 'one-census'), 'one-census');
    const r1 = await scene('red-one', { Kmod: ONE, browsers: BR, rowsOf: pile }); r1.keeper.shutdown();
    ok(r1.ended.includes('9311:3311'), 'RED (C7: one census enough): the pile is ended at the boot\'s census, its first sighting — the C10 leg above would be red', r1.ended);
    const AGAIN = MK.load('src/server/browser-keeper.js', anchored(ksrc, '    if (result === \'survived\') { leaseLeft.add(id);', '    if (result === \'survived\') {', 'left-again'), 'left-again');
    const r2 = await scene('red-again', { Kmod: AGAIN, browsers: BR, rowsOf: (plain) => [lease(9321, 3321, 2, {}, plain)], endAs: () => 'survived' }); await r2.tick(); await r2.tick(); await r2.tick(); r2.keeper.shutdown();
    ok(r2.ended.filter((x) => x === '9321:3321').length > 1, 'RED (C8: the «left» mark taken out): a survivor is signalled again — the C8 leg above would be red', r2.ended);
    const NOATT = MK.load('src/server/browser-keeper.js', anchored(ksrc, '(rec.launch ' + "=== 'attach' ? ok({ pid: rec.pid, starttime: rec.starttime }) : null) || ", '', 'attach-identity-out'), 'attach-identity-out');
    const r3 = await scene('red-attach', { Kmod: NOATT, browsers: { 'bp-000000c3': stopped(3, { launch: 'attach', pid: 9451, starttime: 3351 }) }, rowsOf: (plain) => [lease(9361, 3361, 3, {}, plain)], judge: () => ({ verdict: 'same' }) });
    await r3.tick(); r3.keeper.shutdown();
    ok(r3.ended.includes('9361:3361'), 'RED (C4: the attach road\'s own identity not read): its lease daemon is ended while its browser lives — the C4 leg above would be red', r3.ended);
    if (ME.starttime != null) {
      const CLR = MK.load('src/server/browser-keeper.js', anchored(ksrc, "    if (b && Number.isInteger(b.pid) && b.starttime != null) rec.browserWas = { pid: b.pid, starttime: b.starttime, verdict: String(verdict || 'unproven'), at: now() };\n", '', 'identity-cleared'), 'identity-cleared');
      const r4 = await c13(CLR); await r4.tick(); r4.keeper.shutdown();
      ok(r4.ended.includes('9371:3371'), 'RED (C13: the identity cleared as today): the lease daemon of a browser that LIVES is ended at the second census — the C13 leg above would be red', r4.ended);
    }
    const NOWATCH = MK.load('src/server/browser-keeper.js', anchored(ksrc, '      if (!rows.unread) orphanPending = pending + leaseWatch;', '      if (!rows.unread) orphanPending = pending;', 'no-watch'), 'no-watch');   // stale-pins: kept — the red's planted form is the line this unit replaced
    const r5 = await timerScene(NOWATCH);
    ok(r5.armed === false && r5.ended.length === 0, 'RED (C9: the added count taken out): the timer is not armed after a start with no live browser, and the owned daemon is never judged a second time — the C9 leg above would be red', r5);
    const TIP = MK.load('src/server/browser-keeper.js', anchored(ksrc, '      if (!rows.unread) orphanPending = pending + leaseWatch;', '      orphanPending = pending + leaseWatch;', 'unread-lowers-watch'), 'unread-lowers-watch');   // stale-pins: kept — the red's planted form is the line r11497 cured
    const ru = await unreadTimer(TIP);
    ok(ru.calls === 2 && ru.ended.length === 0, 'RED (r11497, the tip as it was: an unread table lowers the watch): the timer stops at the unread census and the daemon is never judged again — the leg above would be red', ru);
    const MARKED = MK.load('src/server/browser-keeper.js', anchored(anchored(ksrc, "      if (session && session !== ns) return machineConfigFile('machine');", "      if (session && session !== ns) { const r0 = recordFor(profileOfLease(ns)); return machineConfigFile('machine', r0 && r0.browser ? 'x' + r0.browser.pid : null); }", 'file-by-identity'),
      "  function configForCall(ns, session, ex) {", "  const profileOfLease = (ns) => String(ns || '').slice(3).split('-bk-')[0];\n  function configForCall(ns, session, ex) {", 'file-by-identity'), 'file-by-identity');
    const dataDir = path.join(ROOT, 'data-a2fcb-c1'); const km = MARKED.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log: { log() { }, warn() { }, error() { } }, daemonTable: async () => [], endIdentity: async () => 'ended' });
    km.browserOf('bp-000000c1'); const m1 = km.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}); km._reg().browsers['bp-000000c1'].browser = { pid: 9501, starttime: 1501 }; const m2 = km.configForCall('vs-bp-000000c1', 'vs-bk-000000d1', {}); km.shutdown();
    ok(m1 !== m2, 'RED (C1: the lease file named by its browser\'s identity): the file a running session is handed changes when its browser changes — the C1 leg above would be red', { m1, m2 });
  } finally { try { fs.rmSync(MK.dir, { recursive: true, force: true }); } catch { } }
}

// ═══ 主开发 r11524: ⑫ A HELD RECORD IS THE PERSON'S ALONE — the fast half: the census of the class (K7), the words (K6), the trace's
// Forget verdict (K4) and the row's menu (K5); the keeper's own scenes (K1, K2, K3, K4, K6, K8) run in the heavy twin, after ⑩ ═══
console.log('— ⑫ 主开发 r11524: a held record is the person\'s alone (the census of the class, the words, the Forget verdict, the row\'s menu)');
/** K7 / 主开发 r11540 A3 — THE CENSUS OF THE CLASS, CLOSED (no debt rows). In each SCANNED file, every line that ends a process, signals,
 *  closes, stops a display, releases a lease, renames or removes a file or a folder, removes a record or a profile, re-owns, launches
 *  or ends on a paired machine stands AFTER the held judge is asked IN ITS OWN UNIT (a heldFor call on an earlier line or the same one;
 *  the judge's own declaration is no ask), or in a NAMED ROW whose witness — a line of the unit's own code — the census reads: the
 *  person's End itself; a road that cannot reach a held record, its reason in its own text; or a primitive whose EVERY call stands
 *  after the judge in its caller, or in a caller that is itself such a row (a cycle passes nothing). A unit begins at a function
 *  declaration, or at a const/let/var given a function or an arrow, at the file's or the keeper's own indent; comments are not code.
 *  Every OTHER file where such a call on a browser, a profile or its folder lives is found by this census's OWN grep and is a FILE
 *  ROW with its witness: a new file is red until it is one. (Found by the impact scope only when a file this suite names changes: the
 *  whole fast tier reads it at every hosted run.) */
const HELD_VERBS = Object.freeze([
  ['ends a process', /(^|[^\w$.])endProcess\(|(^|[^\w$.])endOrphan\(/],
  ['signals', /\.kill\(/],
  ['closes', /\brt\.close(?:All)?\(|closeForward\(|\brt\.exec\(.*\[\s*'(?:tab',\s*'close|close)'/],
  ['stops a display', /(^|[^\w$.])endDisplay\(|displayKeeper\.stop\(/],
  ['releases a lease', /(^|[^\w$.])detach\(|reg\.leases = (?!reg\.leases\.map\()|\bmediator\.revoke\(/],   // 主开发 r11584 R6 (b): any new lease list (a map keeps every lease: none released) and the mediator's revoke
  ['renames or removes a file or a folder', /\bfs\.(?:promises\.)?(?:renameSync|rename|rmSync|rm|unlinkSync|unlink|rmdirSync|rmdir)\(/],
  ['removes a record or a profile', /delete reg\.browsers\[|reg\.profiles = reg\.profiles\.filter\(|(^|[^\w$])removeProfile\(/],
  ['re-owns', /Object\.assign\(rec, \{ pid: /],
  ['launches', /\brt\.launch\(|(^|[^\w$.])spawnChrome\(/],
  ['ends on a paired machine', /(?:\.call|(?:^|[^\w$.])machineCall)\([^)]*'(?:stop|end-daemon)'/]]);   // r12565 M2: the keeper's ONE road to a paired machine (machineCall) is read as the call it wraps
const PRIM = (sig) => ({ why: 'a primitive: every call stands after the judge in its caller, or in a caller that is a row', callers: true, witness: sig });
const HELD_ROWS = Object.freeze({
  'src/server/browser-keeper.js': Object.freeze({
    writeJsonAtomic: { why: 'the module\'s atomic write renames ITS OWN temp file over its target: no record, no profile\'s folder', witness: 'fs.renameSync(tmp, file);' },
    writeRecordSynced: { why: 'the module\'s synced write renames or removes ITS OWN temp file', witness: 'await fs.promises.rename(tmp, file);' },
    endUnproven: { why: 'THE PERSON\'S END of a row of THE LIST — their own press, by number and start', witness: "site: 'the person\\'s End of a browser VibeSpace" },
    endHeld: { why: 'THE PERSON\'S END of a held record — the one act the law leaves: the identities held there, then its display once', witness: "if (!rec || !rec.held) return { ok: false, code: 'not_held'" },
    endKeptHolder: { why: 'THE PERSON\'S END of a folder\'s kept holder — the lock read again', witness: "site: 'the person\\'s End of a folder\\'s holder'" },
    cloneProfile: { why: 'removes ITS OWN half-made copy folder when a copy fails: a new profile, no record yet', witness: 'try { await fs.promises.rm(d, { recursive: true, force: true }); }' },
    removeProfile: { why: 'its ONE verdict, removeVerdict, refuses a held profile first (K3; the census reads that verdict below)', witness: 'const rv = removeVerdict(id);' },
    closeLeaseSession: { why: 'a lease\'s session is closed only on a LIVE local record (a held record reads stopped)', witness: 'if (!B.isLiveBrowser(rec) || !isLocalRec(rec)) return;' },
    healBrowser: { why: 'the heal of a READY record only (a held record reads stopped)', witness: "if (!rec || !p || rec.state !== 'ready'" },
    reapOrphan: { why: 'only a record ownRec proves — false for every held record', witness: 'if (!rec || !isLocalRec(rec) || !ownRec(rec)) return Promise.resolve(null);' },
    remoteOrphans: { why: 'a PAIRED machine\'s records only (a hold is set on a local record only)', witness: 'if (isLocalRec(rec) || rec.external || !rec.hostId' },
    agentTabAct: { why: 'an agent\'s tab verb acts only on the browser its own resolve hands (a held record is started for nobody)', witness: 'const v = resolveFor({ browserKey: bk, handle, verb:' },
    closeHumanTab: { why: 'the person\'s own tab, on a LIVE local record only', witness: "if (!p || !B.isLiveBrowser(rec) || !isLocalRec(rec)) throw namedError('browser_stopped'" },
    start: { why: 'THE START refuses a held record by the held refusal before anything launches (row B-456e U1, walked and right; the lane\'s choice (1), kept) — one door passes it: the person\'s press on a paired machine\'s record another VibeSpace holds (U2: `take`, judged by takeable)', witness: "if (hr && hr.held && !(take && takeable(hr))) throw namedError('browser_held'" },
    remoteGone: { why: 'a PAIRED machine\'s record this VibeSpace reads live and unheld, by that machine\'s own answer: its forward here and its state, nothing asked or closed there (row B-456e U2)', witness: "rec.stoppedBy = away ? 'elsewhere' : 'ended-there';" },
    endHuman: { why: 'the person\'s browsing ends with its tabs closed on a LIVE local record only', witness: 'if (closeTab && p && B.isLiveBrowser(rec) && isLocalRec(rec)) {' },
    releaseJobHandle: { why: 'a job\'s OWN lease goes with its handle (the job ended): its claim only, nothing of the browser touched', witness: 'for (const l of reg.leases.filter((x) => x.browserKey === handle)) {' },
    dropChild: { why: 'a helper\'s OWN lease goes with it: its claim only', witness: 'if (!reg.children[handle]) return false;' },
    adoptScratch: { why: 'a scratch folder adopted into a NEW profile: no record names it yet', witness: 'try { fs.renameSync(scratchDir, target); }' },
    cliPin: { why: 'the CLI pin file: no profile\'s', witness: 'else fs.rmSync(cliPinFile(), { force: true });' },
    endProcess: PRIM('async function endProcess(pid, starttime'),
    endOrphan: PRIM('async function endOrphan(d, v, {'),
    endDisplay: PRIM('function endDisplay(rec, why) {'),
    endMarked: PRIM('async function endMarked(rec, p) {'),
    sweepNamespace: PRIM('async function sweepNamespace(rec, p, why) {'),
    scanDoor: PRIM('async function scanDoor(rec, scanMark, heldNow = null) {'),
    finishOwed: PRIM('async function finishOwed(rec, site) {'),   // r11604 F3: its callers are the person's End (after the lift) and the Stop's road after its judge
    attachStart: PRIM('async function attachStart(p, rec, prevRec, {'),
    clearProfileLock: PRIM('async function clearProfileLock(p, ns, prev) {'),
    failedOpen: PRIM('async function failedOpen(rec, {'),
    geoStoreAt: PRIM('async function geoStoreAt(p, plan) {'),
    startEphemeral: PRIM('function startEphemeral(p, {'),
    detach: PRIM("function detach({ profileId, profile: ref, browserKey, by = 'agent' } = {}) {"),
    reconcile: { why: 'the kept list it assigns holds every lease of a held profile: each lease no live session carries asks the judge first in the drop loop (r11584 R6 (b)), its revoke after that ask on the same road', witness: 'if (d.lease.profileId && heldFor({ profileId: d.lease.profileId })) { heldKept.push(d); continue; }' },
  }),
  'src/server/browser-trace.js': Object.freeze({
    // B-574d «browser-trace» (lane lg-store-writes, 主开发 r14078): writeJsonAtomic, rewriteIndexAsync's rename and the stop's temp unlink
    // are gone — the ledger and the index's rewrite are the store writer's (its thread renames); their three rows went with them
    // B-574d «browser record» (lane bl-accounts, 主开发 r15260): the superseded picture goes on the recorder's lane, and at a stop in the
    // stop's own turn (it was finalize's)
    laneWork: { why: 'the trace\'s own frame file: the one picture a re-fit superseded, once the new one stands', witness: 'await laneCall(() => fs.promises.unlink(path.join(dir, outOf)));' },
    laneNow: { why: 'the trace\'s own frame file: the one picture a re-fit superseded (the stop writes what waits)', witness: 'fs.unlinkSync(path.join(dir, outOf));' },
    sweepNow: { why: 'the trace\'s own frame files (the size sweep)', witness: 'await fs.promises.unlink(path.join(scopeDir(sc), f));' },
    forgetOrphan: { why: 'an ORPHAN folder only: a registered profile\'s folder is refused (a held record\'s profile is registered), and a live holder too', witness: "p.dir === dir || p.dir === real)) throw namedError('leased'" },
    deleteForgotten: { why: 'a folder Forget moved aside: its record is gone, and a held profile is never forgotten (K4)', witness: 'await fs.promises.rm(row.dir, { recursive: true, force: true });' },
  }),
});
/** the OTHER files: found by the census's own grep (a call into the keeper's acting doors or the trace's Forget on a keeper-like
 *  receiver; or a module that reads a conversation's browser by the keeper and removes or renames files) — each a row */
const HELD_FILE_SIG = /\b(?:k|keeper|kp|kk|ctx\.keeper|keeper\(\)|tr|trace|ks|browserKeeper)\.(?:stop|removeProfile|releaseAll|restartProfile|endHeld|endUnproven|endKeptHolder|stopEphemeralOf|forgetProfile|forgetOrphan|detach|retireEphemeral|forget|managerStop|quitHuman)\(/;   // r11584 R6 (c): the plugins wiring's receiver, the manager's stop and the quit
const HELD_FILE_ROWS = Object.freeze({
  'src/routes/browser.js': { why: 'its presses reach the keeper\'s doors, each of which waits for the proof\'s reads and asks the judge (stop, restartProfile, releaseAll, removeVerdict before removeProfile; endHeld and endUnproven are the person\'s End; a holder\'s own detach)', witness: "if (typeof k.ready === 'function') await k.ready();" },
  'src/routes/browser-trace.js': { why: 'the Delete… door waits for the proof\'s reads before its release and its verdicts', witness: "if (ctx.keeper && typeof ctx.keeper.ready === 'function') await ctx.keeper.ready();" },
  'src/server/window-targets-engine.js': { why: 'a window target\'s opener gone or stopped: the browser keeper\'s stop, which waits for the proof\'s reads and asks the judge', witness: "keeper.stop(rec.id, { why: 'opener-gone' })" },
  'src/server/browser-kept.js': { why: 'a kept folder (named by its key: the folder its conversation\'s ephemeral runs in) is removed only while that ephemeral is not live — and a held one counts as live (the keeper\'s judge)', witness: "typeof k.heldFor === 'function' && k.heldFor({ profileId: e.profileId, spare: true })" },
  'src/routes/peer-link.js': { why: 'a linked VibeSpace\'s own leases go when the person ends that link: a holder that leaves, nothing of the browser touched', witness: "k.detach({ profileId: pid, browserKey: bk, by: 'user' })" },
  'src/server/browser-peer-door.js': { why: 'a peer holder\'s own lease ends with its door: its claim only', witness: "k.detach({ profileId, browserKey: bk, by: 'user' })" },
  'src/routes/desktop-apps.js': { why: 'ctx.keeper here is the DESKTOP keeper: an application\'s stop, no browser record', witness: "ctx.keeper.stop(req.params.id, { why: 'user', force:" },
  'src/lib/voice-input.js': { why: 'a media track\'s stop (the microphone): no browser record', witness: 'stream.getTracks().forEach((tr) => tr.stop())' },
  'src/server/mounts-plugins-wiring.js': { why: 'the plugins\' stop of a browser row (r11584 R6 (c), the ninth file): the keeper\'s managerStop, which enters the Stop that waits for the proof\'s reads and asks the judge, and answers by that Stop\'s own answer (R5)', witness: 'stop: (id) => browserKeeper.managerStop(id)' },
});
const HELD_SCANNED = Object.freeze(['src/server/browser-keeper.js', 'src/server/browser-trace.js']);
const UNIT_RE = /^ {0,2}(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(|^ {0,2}(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?(?:function\b|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/;
const codeOf = (l) => (/^\s*(\*|\/\*|\/\/)/.test(l) ? '' : l.replace(/(^|[\s;{}),])\/\/.*$/, '$1'));
const askRe = /(^|[^\w$])heldFor\(/, declRe = /function\s+heldFor\s*\(/, EXIT_RE = /(^|[^\w$])(?:return|throw|continue|break)\b/;
const indentOf = (c) => /^ */.exec(c)[0].length;
/** 主开发 r11584 R6 (a): AN ASK COVERS ONLY THE ROAD IT GUARDS. Its answer is TESTED, in one of two forms: (exit) the ask inside an
 *  `if (` condition, or its answer named (the last const/let/var before it on its line) and that name read by an `if (` within the
 *  unit's next five code lines — and that if's own line or its body (the lines right after it, deeper) holds a return, a throw, a
 *  continue or a break: it then covers every later line of the BLOCK the ask stands in (an `else`, a closed branch — any code line at a
 *  smaller indent — ends the road); or (guard) the ask NEGATED inside the `if (` of the acting line itself: that line after the ask, and
 *  the if's own body. An ask whose answer is unused, tested with no way out, or standing in another branch covers nothing.
 *  WHAT THE TEXT CANNOT TELL: that the ask names the very profile the act acts on — each road names it its own way (profileId,
 *  rec.profileId, p.id, d.forBrowser, d.lease.profileId, a daemon's resolved profile): the census reads the road, never the value; the
 *  heavy twin's scenes drive each road with a held record of the profile it acts on */
function askRoads(code, unitOf) {
  const roads = [], full = (j) => code[j].trim() !== '';
  code.forEach((c, i) => {
    if (!askRe.test(c) || declRe.test(c)) return;
    const u = unitOf[i], at = c.search(/heldFor\(/), ifAt = c.lastIndexOf('if (', at), ind = indentOf(c);
    const names = [...c.slice(0, at).matchAll(/(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/g)], nm = names.length ? names[names.length - 1][1] : null;
    const win = []; for (let j = i; j < code.length && unitOf[j] === u && win.length < 6; j++) if (full(j)) win.push(j);
    const readsIt = (j) => { const k = code[j].indexOf('if ('); return k >= 0 && new RegExp(`(^|[^\\w$.])${nm.replace(/\$/g, '\\$')}([^\\w$]|$)`).test(code[j].slice(k)); };
    const g = ifAt >= 0 ? i : nm ? win.find(readsIt) : undefined;
    const exitsAt = (gl) => { const k = code[gl].indexOf('if (', gl === i && ifAt >= 0 ? ifAt : 0); if (EXIT_RE.test(code[gl].slice(Math.max(0, k)))) return true; const gi = indentOf(code[gl]); for (let j = gl + 1; j < code.length && unitOf[j] === u; j++) { if (!full(j)) continue; if (indentOf(code[j]) <= gi) break; if (EXIT_RE.test(code[j])) return true; } return false; };
    // the ask NEGATED in its own if guards that if's body only (a way out inside it is taken when NOT held); the polarity of a NAMED
    // answer is not read (`if (!v.ok) throw` is a verdict's own form) — the scenes drive it
    if (ifAt >= 0 && /!\s*(?:[\w$]+\.)?heldFor\($/.test(c.slice(ifAt, at + 'heldFor('.length))) {
      let to = i; for (let j = i + 1; j < code.length && unitOf[j] === u; j++) { if (!full(j)) continue; if (indentOf(code[j]) <= ind) break; to = j; }
      roads.push({ unit: u, from: i, to, kind: 'guard' });
    } else if (g !== undefined && exitsAt(g)) {
      let to = i; for (let j = i + 1; j < code.length && unitOf[j] === u; j++) { if (!full(j)) continue; if (indentOf(code[j]) < ind) break; to = j; }
      roads.push({ unit: u, from: i, to, kind: 'exit' });
    }
  });
  return roads;
}
function heldCensus(text, rows) {
  const lines = String(text).split('\n'), unitOf = [], code = lines.map(codeOf), units = new Map();
  let cur = '(module)';
  lines.forEach((l, i) => { const m = UNIT_RE.exec(l); if (m) cur = m[1] || m[2]; unitOf.push(cur); if (!units.has(cur)) units.set(cur, []); units.get(cur).push(i); });
  const firstAsk = new Map();
  code.forEach((c, i) => { if (askRe.test(c) && !declRe.test(c) && !firstAsk.has(unitOf[i])) firstAsk.set(unitOf[i], i); });
  const roads = askRoads(code, unitOf);
  const onRoad = (u, line) => roads.some((r) => r.unit === u && r.from <= line && line <= r.to);
  const textOf = (u) => (units.get(u) || []).map((i) => code[i]).join('\n');
  const callsOf = (u) => { const re = new RegExp(`(^|[^\\w$.])${u}\\(`), out = []; code.forEach((c, i) => { if (unitOf[i] !== u && re.test(c)) out.push(i); }); return out; };
  const used = new Set();
  const stands = (u, line, path = new Set()) => {
    if (onRoad(u, line)) return true;   // r11584 R6 (a): on the road a TESTED ask guards (was: after any ask in the unit)
    const row = rows[u]; if (!row) return false;
    used.add(u);
    if (!(units.get(u) || []).some((i) => code[i].includes(row.witness))) return false;
    if (!row.callers) return true;
    if (path.has(u)) return false;   // a cycle passes nothing
    const calls = callsOf(u); if (!calls.length) return false;
    const p2 = new Set(path); p2.add(u);
    return calls.every((i) => stands(unitOf[i], i, p2));
  };
  const sites = [];
  code.forEach((c, i) => { for (const [what, re] of HELD_VERBS) if (re.test(c)) sites.push({ line: i + 1, unit: unitOf[i], what }); });
  const bad = sites.filter((s) => !stands(s.unit, s.line - 1));
  return { sites, bad, stale: Object.keys(rows).filter((u) => !used.has(u)), units: [...new Set(sites.map((s) => s.unit))], textOf, firstAsk, unitOf, roads };
}
function heldFileCensus(files, fileRows = HELD_FILE_ROWS, scanned = HELD_SCANNED) {
  const found = [];
  for (const [f, t] of files) { if (scanned.includes(f)) continue; if (HELD_FILE_SIG.test(t) || (/\.ephemeralFor\(/.test(t) && /\bfs\.(?:promises\.)?(?:rm|rmSync|rename|renameSync)\(/.test(t))) found.push(f); }
  return { found, unrowed: found.filter((f) => !fileRows[f]), stale: Object.keys(fileRows).filter((f) => !found.includes(f)), unwitnessed: found.filter((f) => fileRows[f] && !String(files.get(f)).split('\n').some((l) => codeOf(l).includes(fileRows[f].witness))) };
}
const srcFiles = () => {
  const out = new Map(), walk = (d) => { for (const e of fs.readdirSync(path.join(REPO, d), { withFileTypes: true })) { const r = d + '/' + e.name; if (e.isDirectory()) walk(r); else if (/\.(c|m)?js$/.test(e.name)) out.set(r, fs.readFileSync(path.join(REPO, r), 'utf8')); } };
  walk('src'); out.set('server.js', fs.readFileSync(path.join(REPO, 'server.js'), 'utf8')); return out;
};
{
  const FILES = srcFiles();
  const results = HELD_SCANNED.map((f) => [f, heldCensus(FILES.get(f), HELD_ROWS[f])]);
  const all = results.flatMap(([f, c]) => c.bad.map((s) => `${f}:${s.line} ${s.unit} (${s.what})`)), stale = results.flatMap(([f, c]) => c.stale.map((u) => `${f} ${u}`));
  const nSites = results.reduce((n, [, c]) => n + c.sites.length, 0), nUnits = results.reduce((n, [, c]) => n + c.units.length, 0);
  ok(nSites > 0 && all.length === 0 && stale.length === 0, `⑫ A3 THE CENSUS OF THE CLASS, CLOSED: each of the ${nSites} lines of the keeper and the trace that ends, signals, closes, stops a display, releases a lease, renames or removes a file, removes a record, re-owns, launches or ends on a paired machine (in ${nUnits} units) stands after the judge in its own unit, or in a named row whose witness its own code holds — none unnamed, no row stale`, { bad: all.slice(0, 8), stale });
  const fc = heldFileCensus(FILES);
  ok(fc.found.length > 0 && fc.unrowed.length === 0 && fc.stale.length === 0 && fc.unwitnessed.length === 0, `⑫ A3 EVERY FILE where such a call on a browser, a profile or its folder lives (${fc.found.length}, by the census's own grep) is scanned or a file row whose witness it holds`, fc);
  const [, KC] = results[0], [, TC] = results[1];
  const judge = KC.textOf('heldFor');
  ok(/r && r\.held/.test(judge) && /lockKept/.test(judge) && /h\.pid === pid/.test(judge) && /h\.browser && h\.browser\.pid === pid/.test(judge), '⑫ THE ONE JUDGE reads both holds: a record set aside (its held process and its held browser, by number and start) and a folder\'s holder kept for the person', judge.slice(0, 160));
  const MUST = ['orphanCensus', 'bootReown', 'reconcileDisplays', 'removeVerdict', 'releaseAll', 'restartProfile', 'stop', 'adoptAll', 'retireEphemeral', 'markDaemonGone', 'rejudgeLeases', 'attach', 'reconcile', 'folderDoor', 'judgeReplaced' /* 主开发 r15887 */];
  const asks = MUST.filter((u) => !KC.roads.some((r) => r.unit === u));   // r11584 R6 (a): each road's ask TESTED (a road it guards), not only named
  const rv = KC.textOf('removeVerdict');
  ok(asks.length === 0 && rv.indexOf('heldFor(') >= 0 && rv.indexOf('heldFor(') < rv.indexOf("code: 'leased'") && TC.firstAsk.has('forgetProfile'), '⑫ THE ROADS BY NAME ask the judge (the census, the boot\'s re-own, the display, the removal\'s verdict — FIRST, the release, the restart, the Stop, the start\'s adoption, the retire, the gone mark, the grants\' re-judging, the attach\'s remote drop, the replaced drivers\' judgement; the trace\'s Forget)', { asks });
  const st = KC.textOf('stop'), rs = KC.textOf('restartProfile'), ra = KC.textOf('releaseAll');
  ok(/if \(pre\) stopping\.add\(profileId\);\s*try \{ await pathsReady; \} finally \{ if \(pre\) stopping\.delete\(profileId\); \}/.test(st) && !/if \(why !== 'user'\) \{\s*await pathsReady/.test(st) && /\n\s*await pathsReady;\n/.test(rs) && ra.indexOf('await pathsReady;') >= 0 && ra.indexOf('await pathsReady;') < ra.indexOf('heldFor('), '⑫ A1 EVERY PRESS WAITS THE PROOF\'S READS before it asks: the Stop (every reason, the person\'s too — its stopping mark set in the caller\'s turn and taken off after the wait), the restart (every caller) and the Delete… door\'s release');
  const K0 = FILES.get('src/server/browser-keeper.js');
  // 主开发 r11550 P1: the read at the press is the facts module's judge of a living number (no path of the process file system)
  const ng = KC.textOf('numberGoneAtPress');
  ok(/F\.pidAlive\(pid\)/.test(ng) && !/\/proc/.test(ng) && /rejudgeLeases\(id, 'its hold ended'\)/.test(KC.textOf('holdsLooked')), '⑫ P1 + P2 BY NAME: the read at the press asks the facts module\'s judge of a living number, never a path; a lifted hold\'s leases are judged again');
  // 主开发 r11551: THE CENSUS OF THE LIFTS (A3's family) — every line that LIFTS a hold (a record's held field removed, a kept holder
  // dropped) stands in a unit that looks again AT or AFTER it (holdsLooked), or in a named row whose witness its own code holds: a COPY
  // that hides or lays the field (the record keeps its hold); a release that ends in a judging that looks; a helper whose every call
  // stands in a unit that looks after it
  const LIFT_RE = /delete [A-Za-z0-9_$.]+\.held\b|lockKept\.(?:delete|clear)\(/, LOOK_RE = /(^|[^\w$])holdsLooked\(\)/;
  const LIFT_ROWS = Object.freeze({
    agentBrowserView: { why: 'the view handed to an agent: a COPY whose held field is hidden (the record keeps its hold)', witness: 'const held = rest.held; delete rest.held;' },
    heldProbe: { why: 'the proof\'s probe: a COPY with the held identity laid on it for the verdict (the record keeps its hold)', witness: 'const heldProbe = (rec) => { const h = rec.held, p = { ...rec }; delete p.held;' },
    releasePending: { why: 'the held-pending release ends in proveRecords(), whose judging looks again', witness: '    proveRecords();' },
    releaseHeldRecord: { why: 'a helper: every call stands in a unit that looks after it', callers: true, witness: 'function releaseHeldRecord(rec) {' },
    clearProfileLock: { why: 'a start\'s lock read: every call stands in a unit that looks after it', callers: true, witness: 'async function clearProfileLock(p, ns, prev) {' },
  });
  function liftCensus(text, rows = LIFT_ROWS) {
    const lines = String(text).split('\n'), code = lines.map(codeOf), unitOf = [];
    let cur = '(module)'; lines.forEach((l) => { const m = UNIT_RE.exec(l); if (m) cur = m[1] || m[2]; unitOf.push(cur); });
    const lastLook = new Map(); code.forEach((c, i) => { if (LOOK_RE.test(c) && !/function\s+holdsLooked\s*\(/.test(c)) lastLook.set(unitOf[i], i); });
    const used = new Set();
    const stands = (u, line, path = new Set()) => {
      if (lastLook.has(u) && lastLook.get(u) >= line) return true;
      const row = rows[u]; if (!row) return false;
      used.add(u);
      if (!code.some((c, i) => unitOf[i] === u && c.includes(row.witness))) return false;
      if (!row.callers) return true;
      if (path.has(u)) return false;
      const re = new RegExp(`(^|[^\\w$.])${u}\\(`), calls = []; code.forEach((c, i) => { if (unitOf[i] !== u && re.test(c)) calls.push(i); });
      if (!calls.length) return false;
      const p2 = new Set(path); p2.add(u);
      return calls.every((i) => stands(unitOf[i], i, p2));
    };
    const lifts = []; code.forEach((c, i) => { if (LIFT_RE.test(c)) lifts.push({ line: i + 1, unit: unitOf[i] }); });
    return { lifts, bad: lifts.filter((x) => !stands(x.unit, x.line - 1)), stale: Object.keys(rows).filter((u) => !used.has(u)) };
  }
  const lc = liftCensus(K0);
  ok(lc.lifts.length > 0 && lc.bad.length === 0 && lc.stale.length === 0, `⑫ r11551 THE CENSUS OF THE LIFTS: each of the keeper's ${lc.lifts.length} lines that lifts a hold (a held field removed, a kept holder dropped) is followed by a look in its own unit, or is a named row whose witness its code holds — none unnamed, no row stale`, { bad: lc.bad, stale: lc.stale });
  ok(liftCensus(K0 + '\n  function plantedLift(rec) { delete rec.held; }\n').bad.some((x) => x.unit === 'plantedLift'), '⑫ r11551 RED CONTROL (a lift with no look): named');
  ok(((b) => b.length === 1 && b[0].unit === 'releaseHeldRecord' && /delete rec\.held/.test(K0.split('\n')[b[0].line - 1]))(liftCensus(editAnchor(K0, "    holdsLooked();   // 主开发 r11551: the person's answer releases the holds it ends", '    ;   // ', 'src/server/browser-keeper.js')).bad), '⑫ r11551 RED CONTROL (the answer to the doubt with no look, as at the first form of this commit): RED, naming exactly the lift that lost its look — the helper\'s own «delete rec.held» (releaseHeldRecord), reached by its call in the answer — and nothing else');
  ok(liftCensus(editAnchor(K0, '      holdsLooked();   // r11550 P2: its leases judged again, once', '      ;', 'src/server/browser-keeper.js')).bad.some((x) => x.unit === 'endHeld'), '⑫ r11551 RED CONTROL (the person\'s End with no look): named');
  const plant = (t) => heldCensus(t, HELD_ROWS['src/server/browser-keeper.js']).bad.map((s) => s.unit);
  ok(plant(K0 + '\n  const sweepHeldArrow = async (rec) => { await endProcess(rec.pid, rec.starttime); };\n').includes('sweepHeldArrow'), '⑫ A3 RED CONTROL (an ARROW that ends a process, at the keeper\'s indent): named — its own unit, never the function above it');
  ok(plant(K0 + '\n  async function plantedLate(rec) {\n    await endProcess(rec.pid, rec.starttime);\n    if (heldFor({ profileId: rec.profileId })) return;\n  }\n').includes('plantedLate'), '⑫ A3 RED CONTROL (an ending line BEFORE the judge in a function that asks later): named');
  const pc = plant(K0 + '\n  async function plantedClose(rec) { await rt.closeAll(rec.ns, {}); }\n  function plantedDetach(l) { detach(l); }\n  async function plantedLaunch(p) { await rt.launch(p.id, []); }\n');
  ok(pc.includes('plantedClose') && pc.includes('plantedDetach') && pc.includes('plantedLaunch'), '⑫ A3 RED CONTROL (a close, a detach and a launch outside the judge): each named', pc.slice(-3));
  ok(plant(editAnchor(K0, '  function heldFor({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n', '  function heldFor({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n    endProcess(1, 1);\n', 'src/server/browser-keeper.js')).includes('heldFor'), '⑫ A3 RED CONTROL (an end inside the judge\'s own unit: its declaration is no ask): named');
  const cy = heldCensus(K0 + '\n  async function cycA(r) { await endProcess(r.pid, r.starttime); return cycB(r); }\n  async function cycB(r) { return cycA(r); }\n', { ...HELD_ROWS['src/server/browser-keeper.js'], cycA: PRIM('async function cycA(r) {'), cycB: PRIM('async function cycB(r) {') });
  ok(cy.bad.some((s) => s.unit === 'cycA'), '⑫ A3 RED CONTROL (two primitive rows that call each other): a cycle passes nothing', cy.bad.map((s) => s.unit).slice(-2));
  ok(heldCensus(K0, { ...HELD_ROWS['src/server/browser-keeper.js'], ghostRoad: { why: 'a road that is gone', witness: 'x' } }).stale.includes('ghostRoad'), '⑫ A3 RED CONTROL (a row for a road that is gone): stale, named');
  const { healBrowser: _drop, ...noHeal } = HELD_ROWS['src/server/browser-keeper.js'];
  ok(heldCensus(K0, noHeal).bad.some((s) => s.unit === 'healBrowser'), '⑫ A3 RED CONTROL (a road\'s row taken out): its lines named');
  ok(heldCensus(K0, { ...HELD_ROWS['src/server/browser-keeper.js'], reapOrphan: { ...HELD_ROWS['src/server/browser-keeper.js'].reapOrphan, witness: 'a reason its own code does not hold' } }).bad.some((s) => s.unit === 'reapOrphan'), '⑫ A3 RED CONTROL (a row whose witness its own code no longer holds): named');
  ok(plant(editAnchor(K0, '      if (heldFor({ profileId: d.forBrowser, spare: true })) continue;', '      ;', 'src/server/browser-keeper.js')).includes('reconcileDisplays'), '⑫ A3 RED CONTROL (the display reconcile without its judge, as at the train\'s tip): named');
  const nf = new Map(FILES); nf.set('src/server/planted-road.js', 'module.exports = (keeper, id) => keeper.removeProfile(id);\n');
  ok(heldFileCensus(nf).unrowed.includes('src/server/planted-road.js'), '⑫ A3 RED CONTROL (a NEW file that removes a profile through the keeper): red until it is a row');
  // 主开发 r11584 R6: the three gaps the readers showed, each with its planted control
  const pa = plant(K0 + '\n  async function plantedBranch(rec, x) {\n    if (x) {\n      if (heldFor({ profileId: rec.profileId })) return;\n    } else {\n      await endProcess(rec.pid, rec.starttime);\n    }\n  }\n'
    + '  async function plantedUnused(rec) {\n    heldFor({ profileId: rec.profileId });\n    await endProcess(rec.pid, rec.starttime);\n  }\n'
    + '  async function plantedNoWayOut(rec) {\n    if (heldFor({ profileId: rec.profileId })) log.warn?.(\'held\');\n    await endProcess(rec.pid, rec.starttime);\n  }\n'
    + '  async function plantedAfterGuard(rec) {\n    if (!heldFor({ profileId: rec.profileId })) log.log?.(\'free\');\n    await endProcess(rec.pid, rec.starttime);\n  }\n');
  ok(['plantedBranch', 'plantedUnused', 'plantedNoWayOut', 'plantedAfterGuard'].every((u) => pa.includes(u)), '⑫ R6 (a) RED CONTROLS (an ask in ONE branch and the end on another; an ask whose answer is unused; an ask tested with no way out; an end after a negated ask\'s own if): each named — an ask covers only the road it guards', pa.slice(-4));
  const pg = plant(K0 + '\n  async function plantedGuarded(rec) {\n    if (!heldFor({ profileId: rec.profileId })) await endProcess(rec.pid, rec.starttime);\n    { const hh = heldFor({ profileId: rec.profileId });\n      if (hh) {\n        continue;\n      } }\n    await endProcess(rec.pid, rec.starttime);\n  }\n');
  ok(!pg.includes('plantedGuarded'), '⑫ R6 (a) CONTROL (the two tested forms: a negated ask in the acting line\'s own if; a named answer whose if leaves the road): green', pg.slice(-2));
  const pb = plant(K0 + '\n  function plantedLeaseList(kept) { reg.leases = kept; }\n  function plantedRevoke(l) { if (mediator) mediator.revoke({ profileId: l.profileId, browserKey: l.browserKey }); }\n');
  ok(pb.includes('plantedLeaseList') && pb.includes('plantedRevoke') && !plant(K0 + '\n  function plantedLeaseMap(d) { reg.leases = reg.leases.map((l) => (l === d.old ? d.lease : l)); }\n').includes('plantedLeaseMap'), '⑫ R6 (b) RED CONTROLS (a new lease list and the mediator\'s revoke outside the judge): each named; a lease replaced in place (a map: none released) is no release', pb.slice(-2));
  ok(heldCensus(editAnchor(K0, 'if (d.lease.profileId && heldFor({ profileId: d.lease.profileId })) { heldKept.push(d); continue; }', 'if (false) { heldKept.push(d); continue; }', 'src/server/browser-keeper.js'), HELD_ROWS['src/server/browser-keeper.js']).bad.some((s) => s.unit === 'reconcile'), '⑫ R6 (b) RED CONTROL (the reconcile with no ask, as at the tip): its revoke and its kept list named');
  const nf9 = new Map(FILES); nf9.set('src/server/planted-wiring.js', 'module.exports = (browserKeeper) => ({ stop: (id) => browserKeeper.managerStop(id), quit: (k) => browserKeeper.quitHuman(k) });\n');
  const fc9 = heldFileCensus(nf9), fcTip = heldFileCensus(FILES, (({ ['src/server/mounts-plugins-wiring.js']: _w, ...rest }) => rest)(HELD_FILE_ROWS));
  ok(fc9.unrowed.includes('src/server/planted-wiring.js') && fcTip.unrowed.includes('src/server/mounts-plugins-wiring.js'), '⑫ R6 (c) RED CONTROLS (a NEW file reaching the manager\'s stop or the quit through browserKeeper; the plugins wiring with its row taken out, as at the tip): each red until it is a row', { new: fc9.unrowed, tip: fcTip.unrowed });
  // 主开发 r11585 (b): THE RELEASED NUMBER's GUARD ENDS AT A START THAT PASSED THE FOLDER's LOCK READ — each start's lock read drops it right
  // after, on a pass only (a refusal keeps it), and the two places a start makes its new record carry it from the record before
  const guardAtStarts = (t) => { const ls = String(t).split('\n'), at = ls.map((l, i) => (/const lk = await clearProfileLock\(/.test(codeOf(l)) ? i : -1)).filter((i) => i >= 0);
    return { reads: at.length, drops: ls.filter((x) => codeOf(x).includes('if (lk.ok) delete rec.released;')).length, carries: (String(t).match(/if \((prev|prevRec) && \1\.released && p\.dir\) rec\.released = \1\.released;/g) || []).length }; };   // r11604 F6: carried only for a profile with a folder; dropped at every passed read
  const gs = guardAtStarts(K0), gp = guardAtStarts(K0 + '\n  async function plantedStart(p, ns, prev) {\n    const lk = await clearProfileLock(p, ns, prev);\n    if (!lk.ok) throw new Error(lk.error);\n  }\n');
  ok(gs.reads === 3 && gs.drops === 3 && gs.carries === 2 && gp.reads === 4 && gp.drops === 3, '⑫ r11585 (b) THE GUARD AT THE STARTS: each of the three starts\' lock reads has its drop of the released number on a pass (one each; the drive is test-hub-mark\'s leg); both new records carry it only with a folder; RED CONTROL: a planted fourth lock read with no drop is counted short', { gs, gp });
}
{
  // K6 (and K3, K4): the held refusal's words say WHAT was refused — the start's are unchanged
  const BPm = require('../src/browser-profiles.js');
  const w = (a) => BPm.heldRefusalText('P', a), tail = (s) => s.slice(s.indexOf(':'));
  ok(/^"P" was not started: when this VibeSpace started, it found a browser of it running/.test(BPm.heldRefusalText('P')) && !/ is running /.test(BPm.heldRefusalText('P')) && /^"P" was not removed: /.test(w('removed')) && /^"P" was not deleted: /.test(w('deleted')) && /^"P" was not restarted: /.test(w('restarted')) && /^"P" was not started: /.test(w('eaten')) && tail(w('removed')) === tail(BPm.heldRefusalText('P')),
    '⑫ K6 + A5 THE WORDS STAY TRUE: the held refusal names what was refused (started, removed, deleted, restarted; anything else reads as the start) and says what was FOUND at the start, in the past tense — never «is running» between loads', [w('removed').slice(0, 40), w('eaten').slice(0, 30)]);
  // K4: the trace's Forget verdict refuses a held profile FIRST (before its leases are even read)
  const TRm = require('../src/browser-trace.js');
  const prof = { id: 'bp-000000d4', label: 'Held d4', dir: path.join(ROOT, 'held-d4') };
  const v = TRm.forgetVerdict({ profile: prof, leases: [{ profileId: prof.id, browserKey: 'bk-000000d4' }], browsers: {}, heldBy: { profileId: prof.id } });
  const v0 = TRm.forgetVerdict({ profile: prof, leases: [], browsers: {} });
  ok(v.ok === false && v.code === 'browser_held' && /^"Held d4" was not deleted: /.test(v.error) && (v0.code !== 'browser_held'), '⑫ K4 THE FORGET VERDICT: a held profile is refused by the held refusal\'s code and words, asked before its leases; one not held is judged as before', { v: v.code, v0: v0.code });
  const trRed = path.join(ROOT, 'trace-held-red.js');
  fs.writeFileSync(trRed, absReq(editAnchor(fs.readFileSync(path.join(SRCDIR, 'browser-trace.js'), 'utf8'), "  if (heldBy) return { ok: false, code: 'browser_held'", "  if (false) return { ok: false, code: 'browser_held'", 'src/browser-trace.js'), SRCDIR));
  const vr = require(trRed).forgetVerdict({ profile: prof, leases: [], browsers: {}, heldBy: { profileId: prof.id } });
  ok(vr.code !== 'browser_held', '⑫ K4 RED CONTROL (the verdict as at the tip): a held profile passes on to be forgotten', vr);
  // K5: the row's menu — a held row offers End it… and no Delete…
  const PM = await import(new URL('../src/lib/browser-panel-model.js', import.meta.url).href);
  const row = { id: 'bp-000000d5', label: 'Held d5', state: 'stopped', live: false }, idsOf = (m) => m.filter((x) => !x.sep).map((x) => x.id);
  const mh = idsOf(PM.rowMenu(row, { held: { endable: true } })), mo = idsOf(PM.rowMenu(row, {}));
  ok(mh.includes('end-held') && !mh.includes('delete') && mo.includes('delete') && !mo.includes('end-held'), '⑫ K5 THE ROW\'S MENU: a held row offers End it… and NO Delete… (absent, never greyed: its act is the person\'s End); a row not held offers Delete… as before', { mh, mo });
  const pmRed = path.join(ROOT, 'panel-model-held-red.mjs');
  fs.writeFileSync(pmRed, editAnchor(fs.readFileSync(path.join(SRCDIR, 'lib/browser-panel-model.js'), 'utf8'), '  if (!notOurs(r) && (!x.held || x.held.remote)) { out.push({ sep: true });', '  if (!notOurs(r)) { out.push({ sep: true });', 'src/lib/browser-panel-model.js'));   /* r12565 M4: the line as it reads now (a paired machine's held row draws Delete) */   // stale-pins: kept — the red's planted form is the menu as it stood at the tip
  const PMr = await import(new URL(`file://${pmRed}`).href);
  ok(idsOf(PMr.rowMenu(row, { held: { endable: true } })).includes('delete'), '⑫ K5 RED CONTROL (the menu as at the tip): Delete… offered on a held row');
  // 主开发 r11540 A6: THE PAGE's REAL CALL hands the row's held fact to the menu (the row's model, then its ⋯ menu from that same model)
  const VIEW = fs.readFileSync(path.join(SRCDIR, 'lib/browser-trace-view.js'), 'utf8');
  const hands = (t) => /const x = \{ openLeft: openLeftOf\(r\.id\), held: heldOf\(r\.id\),/.test(t) && /openRowMenu\(r, x, menuBtn\)/.test(t) && /const items = rowMenu\(r, x\)/.test(t);
  ok(hands(VIEW), '⑫ A6 THE PAGE\'s OWN CALL: the row\'s model carries held: heldOf(r.id), and its ⋯ menu is built from that same model (rowMenu(r, x))');
  ok(!hands(editAnchor(VIEW, 'held: heldOf(r.id), ', '', 'src/lib/browser-trace-view.js')), '⑫ A6 RED CONTROL (the held fact not handed): the pin fails');
  const pmPast = PM.stateLines({ id: 'bp-000000d6', state: 'stopped' }, { held: { whose: 'program', why: '' } }).map((x) => x.text).join(' ');
  ok(/was found open in a browser VibeSpace did not start/.test(pmPast) && !/ is open in a browser/.test(pmPast), '⑫ A5 THE ROW\'S WORDS (a folder\'s holder): what was FOUND, in the past tense — never «is open» between loads', pmPast);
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
  ok(nv.prove.map((x) => x.pid).join() === '501' && nv.leave.map((x) => x.pid).join() === '502,503,504,506' && nv.leave.map((x) => x.unproven === true).join() === 'true,true,false,true' && /did not answer/.test(nv.leave[2].why), '⑨ PURE: the namespace\'s verdict — proven only an answer whose socket folder is the record\'s namespace and whose start is at or after the record\'s; a foreign folder, an earlier start, no answer (its table pid named), no start: LEFT, each with its why; nothing running: nothing', nv);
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
  // 主开发 r11540 A1: every Stop now waits for the proof's reads — the keeper's own daemon carries the product's proof (its launch config),
  // so the record a person's Stop judges is one the hub PROVED (before, the Stop acted while the proof was still being read)
  const kd = sleeper(launchCfgOf(dataDir, eph ? 'ephemeral' : 'machine', eph ? KEY : pid0)); await startedAll([kd]); const kst = F.procStart(kd.pid);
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
  const KNf = keeperCopy('no-filter', [['(why !== LATE_OPEN && (isMediated(p) || starting.has(rec.profileId)))', '(why !== LATE_OPEN && starting.has(rec.profileId))']]);
  const mr = KNf ? await stopLeg(KNf, 'm-red', { kind: 'mediated' }) : null;
  ok(gateOf(mr) && !mr.leaseStands, '⑨(c) RED CONTROL (a copy without the filter): the mediated profile\'s conversation daemon is ended', mr);
  const f = await stopLeg(K, 'f', { foreign: true });
  ok(f.leaseStands && f.state === 'failed' && /NOT stopped — a daemon of this profile still stands: pid \d+ \(vs-bk-000000b1: its socket folder is not this record's namespace: not proven, left\)/.test(f.lastError), '⑨(e) what is NOT proven is LEFT and SAID with its pid; a person\'s Stop never answers «stopped» while it stands (the row reads failed)', f);
  const KNw = keeperCopy('stopped-alone', [["      rec.state = 'failed'; rec.standing = true;\n", "      rec.standing = true;\n"]]);
  const fr = KNw ? await stopLeg(KNw, 'f-red', { foreign: true }) : null;
  ok(gateOf(fr) && fr.leaseStands && fr.state === 'stopped', '⑨(e) RED CONTROL (a copy whose answer keeps «stopped»): the row says stopped while the daemon stands', fr);
}
/** the boot over a record whose daemon the table shows: `scene` 'silent' (the recorded process, its session info runs out, its page
 *  answers — adoption), 'replaced' (another daemon under the record's mark: proven or `foreign`) */
async function bootScene(Kmod, tag, { scene = 'silent', foreign = false, silentReplaced = false, bornBefore = false, ticks = false, proof = true, recordState = 'ready', late = false, noMoment = false, cut = false } = {}) {
  const base = path.join(ROOT, 'boot9-' + tag), dataDir = path.join(base, 'data'), cfg = path.join(dataDir, 'browser-env'), run = path.join(base, 'ns', 'run');
  fs.mkdirSync(cfg, { recursive: true }); fs.mkdirSync(run, { recursive: true });
  const pid0 = 'bp-00000092', ns = `vs-${pid0}`, [PX] = await deadPorts(1);
  const own = proof ? launchCfgOf(dataDir, 'machine', pid0) : null;   // 主开发 r11522: the stand-ins run with what the table says they run with
  let old, ost, d, dst;
  if (bornBefore) { d = sleeper(own); await startedAll([d]); dst = F.procStart(d.pid); await tickPast(dst); old = sleeper(own); await startedAll([old]); ost = F.procStart(old.pid); }   // r10093 (c): a tick past d's start (was a 40 ms nap), so «born before» is strict   // the replaced daemon born BEFORE the record's (r9551 L2)
  else { old = sleeper(own); await startedAll([old]); ost = F.procStart(old.pid); await tickPast(ost); d = sleeper(own); await startedAll([d]); dst = F.procStart(d.pid); }
  if (scene === 'replaced') { try { old.kill('SIGKILL'); } catch { } await goneBy(old.pid); }
  const url = `ws://127.0.0.1:${PX}/devtools/browser/aaaaaaaa-9999-xxxx`;
  const recd = scene === 'silent' ? { pid: old.pid, starttime: ost, state: 'ready', cdpUrl: url } : { pid: old.pid, starttime: ost, state: recordState, cdpUrl: url, ...(recordState === 'stopped' ? { endedAt: Date.now() - H } : {}) };   // the keeper of this scene runs on the real clock
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [{ id: pid0, label: 'Boot ' + tag, dir: path.join(base, 'prof'), createdAt: NOW - 9 * H }], leases: [],
    browsers: { [pid0]: { profileId: pid0, ns, socketDir: run, hostId: null, external: false, webmcpOff: true, ...recd, ...(noMoment ? { pid: null, starttime: null, state: 'failed', endedAt: NOW - MIN, lastError: 'the browser did not start', standing: true, standingBy: { what: 'unproven', procs: [{ pid: d.pid, starttime: dst }] }, standingWas: { standingText: 'its browser survived' } } : {}), ...(late ? { openUnresolved: true, openLeft: { what: 'silent', kind: 'named', at: 1 } } : {}), ...(cut ? { state: 'starting', standingWas: { standingText: 'its browser survived' } } : {}) } } }));   // row B-4112: the recorded process was launched with the WebMCP pair; late: a failed start's mark (r15352); noMoment: a failed start's record as an older version could write it, the folder and no moment (r15745), a Stop refused over it (r15769); cut: VibeSpace ended while that start was out, over a row with a refused Stop (r16149 (d))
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
  const r = { state: v.state, pid: v.pid, late: !!v.openUnresolved || !!v.openLeft, stands: !!v.standing || !!v.standingBy, aside: 'standingWas' in (kk._reg().browsers[pid0] || {}), sameFolder: v.socketDir === run, note: v.note || '', notStartedByHub: !!v.notStartedByHub, stamp: (kk._reg().browsers[pid0] || {}).webmcpOff ?? null, liveStands: F.pidAlive(live.pid) && F.sameProcess(live.pid, F.procStart(live.pid)), livePid: live.pid, lines: lines.filter((l) => /boot: the browser daemon|ENDED-BY-SEAM|RE-OWNED|REPORTED/.test(l)), ...premiseOf(kk, pid0, own, 'machine', pid0) };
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
  // row B-4112 (主开发 r15036): the launch's WebMCP stamp goes with the PROCESS it was written for — the same one keeps it over the boot,
  // another one re-owned under the record has none (it was started without the pair, which laid on it would start its browser again)
  ok(gateOf(g.state === 'ready' && g.liveStands) && verdictOf(g.stamp === true) && gateOf(h.state === 'ready' && h.pid === h.livePid) && verdictOf(h.stamp === null), '⑨ B-4112: a boot keeps the WebMCP stamp of the recorded process (⑨(g)) and takes it off a record whose daemon is another process (⑨(f))', { same: g.stamp, another: h.stamp });
  // the stamp goes at two places on this road since r15094: where the boot marks the recorded process gone, and at the re-own — the copy keeps it at both
  const KNs = keeperCopy('stamp-over-reown', [["if (daemonGone(rec)) { delete rec.webmcpOff; reapOrphan(rec, 'boot'); }", "if (daemonGone(rec)) { reapOrphan(rec, 'boot'); }"], ['rec.notStartedByHub = true; delete rec.webmcpOff;', 'rec.notStartedByHub = true;']]);
  const hs = KNs ? await bootScene(KNs, 'h-stamp-red', { scene: 'replaced' }) : null;
  ok(gateOf(hs) && gateOf(hs.state === 'ready' && hs.pid === hs.livePid) && hs.stamp === true, '⑨ B-4112 RED CONTROL (the stamp stays on the record): another process is taken for one launched with the pair', hs);
  // a record that says «stopped» is not walked by the boot's adoption: the re-own alone takes the stamp off it, and a copy without that one place keeps it
  const st = await bootScene(K, 'h-stopped', { scene: 'replaced', recordState: 'stopped' });
  ok(gateOf(st.state === 'ready' && st.pid === st.livePid && st.notStartedByHub) && verdictOf(st.stamp === null), '⑨ B-4112: a record that says «stopped», another daemon re-owned under it: the re-own takes the stamp off it', st);
  const KNr = keeperCopy('stamp-over-reown-alone', [['rec.notStartedByHub = true; delete rec.webmcpOff;', 'rec.notStartedByHub = true;']]);
  const str = KNr ? await bootScene(KNr, 'h-stopped-red', { scene: 'replaced', recordState: 'stopped' }) : null;
  ok(gateOf(str) && gateOf(str.state === 'ready' && str.pid === str.livePid) && str.stamp === true, '⑨ B-4112 RED CONTROL (a copy whose re-own leaves the stamp): the stopped record names another process and still carries it', str);
  // 主开发 r15352: that daemon was the driver a failed start had left; it is the profile's own from here on, so the mark goes and its folder stays
  const hl = await bootScene(K, 'hl', { scene: 'replaced', late: true }), KNl = keeperCopy('re-own-keeps-mark', [["      forgetOpen(rec); recaptureBrowser(rec, 'boot'); dirty = true;", "      recaptureBrowser(rec, 'boot'); dirty = true;"]]);   // stale-pins: kept — the red's planted form is the line r15352 replaced
  const hlr = KNl ? await bootScene(KNl, 'hl-red', { scene: 'replaced', late: true }) : null;
  ok(hl.state === 'ready' && hl.pid === hl.livePid && !hl.late && hl.sameFolder, '⑨(f) r15352: a driver a failed start had left, re-owned at a hub start: the record\'s mark goes, its folder stays', hl);
  ok(gateOf(hlr) && hlr.state === 'ready' && hlr.late, '⑨(f) r15352 RED CONTROL (the mark left on it): a live record still says that its driver did not answer', hlr);
  // 主开发 r15769: a failed record that an older version left with the folder and no moment: the daemon that answers there comes to the hub start by its OWN launch
  // file (this profile's, in this data folder), and is taken back by it, as the release did: left, it would hold the folder against every start
  const nm = await bootScene(K, 'nm', { scene: 'replaced', noMoment: true }), KNm = keeperCopy('no-moment-no-way', [['String(i.socketDir) === String(rec.socketDir) && !(Number(', 'String(i.socketDir) === String(rec.socketDir) && rec.starttime != null && !(Number(']]), nmr = KNm ? await bootScene(KNm, 'nm-red', { scene: 'replaced', noMoment: true }) : null;
  ok(nm.liveStands && nm.state === 'ready' && nm.pid === nm.livePid && nm.sameFolder && !nm.late && !nm.stands && !nm.aside && !nm.lines.some((l) => /ENDED-BY-SEAM/.test(l)), '⑨ r15769: a record with the folder and no moment: the daemon started with this profile\'s own launch file is taken back at a hub start: its Stop works again, and what an earlier Stop said of it goes', nm);
  ok(gateOf(nmr) && nmr.liveStands && nmr.state === 'failed' && nmr.stands && new RegExp(`a live browser daemon \\(pid ${nmr.livePid}\\) still holds this profile`).test(nmr.note), '⑨ r15769 RED CONTROL (a missing moment refuses it): REPORTED and left, the row stays failed over a browser that holds the folder', nmr);
  const KNa = keeperCopy('re-own-keeps-it-aside', [[' delete rec.standingOf; delete rec.standingWas;', ' delete rec.standingOf;']]), nma = KNa ? await bootScene(KNa, 'nma-red', { scene: 'replaced', noMoment: true }) : null;
  const ct = await bootScene(K, 'ct', { cut: true }), KCt = keeperCopy('adopted-keeps-it-aside', [["      if (v.state === 'ready') delete rec.standingWas;", '      /* RED: it stays on the record of a start that came up */']]), ctr = KCt ? await bootScene(KCt, 'ct-red', { cut: true }) : null;
  ok(ct.state === 'ready' && ct.liveStands && ct.pid === ct.livePid && !ct.aside, '⑨ r16149 (d): a start that VibeSpace\'s own end cut had come up: a hub start takes its browser over, and what it kept aside of a refused Stop goes', ct);
  ok(gateOf(ctr) && ctr.state === 'ready' && ctr.aside, '⑨ r16149 (d) RED CONTROL (it stays on the adopted record): a later start over this browser would say it again', ctr);
  ok(gateOf(nma) && nma.state === 'ready' && !nma.stands && nma.aside, '⑨ r15769 RED CONTROL (what a cut start kept of that Stop stays): a later start over this browser would say it again', nma);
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
    ['for (let i = 0; i < xl.length; i++) { if (heldNow() || (await endProcess(xl[i].pid', 'for (let i = 0; i < 0; i++) { if (heldNow() || (await endProcess(xl[i].pid']]);   // r11604 F1/F3 moved the loop: the same red (its own display not ended)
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
    const cfgC1 = launchCfgOf(dataDir, 'machine', 'bp-000000c1'), kd = sleeper(cfgC1), br = sleeper(cfgC1); await startedAll([kd, br]);   // r11540 A1: the proof (a browser carries its daemon's launch config)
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

console.log('— ⑫ 主开发 r11524: a held record is the person\'s alone — the keeper\'s own scenes (stand-ins only; no number a real process could hold is signalled)');
/** a world whose record THE LOAD SETS ASIDE: a live stand-in the record names as its own process, with NO proof (no launch config in its
 *  environment: the hub cannot prove it started it). `kind` 'named' (the driver road), 'attach' (its display session too), 'ephemeral';
 *  `lease`: its own conversation leases it, `other`: another conversation's lease too; `table`: the census's rows over that stand-in —
 *  'silent' (a Chrome child whose endpoint never answers) or 'bare' (no Chrome), each started two minutes ago and carrying this keeper's
 *  launch mark; `boot`: the hub's start runs (its proof's reads end first). The census's own end is the endIdentity seam (a stand-in it
 *  names is ended by its own handle); the person's End ends the stand-in by its number and start, as the product does. */
async function heldWorld(Kmod, tag, { kind = 'named', lease = false, other = null, table = null, boot = true, recordLive = true, kept = false, noStart = false, preHeld = false, withBrowser = null, noMark = false, lateStopMs = 0, hooks = {}, pathReadMs = null, stubborn = false, deadLease = null } = {}) {
  const BPr = require('../src/browser-profiles.js'), DAm = require('../src/desktop-apps.js');
  const base = path.join(ROOT, 'held12-' + tag), dataDir = path.join(base, 'data'), prof = path.join(base, 'prof'), run = path.join(base, 'ns', 'run');
  for (const x of [path.join(dataDir, 'browser-env'), prof, run]) fs.mkdirSync(x, { recursive: true });
  const eph = kind === 'ephemeral', pid0 = eph ? 'bp-e00000d1' : 'bp-000000d1', KEY = 'bk-000000d1', mark = eph ? KEY : pid0;
  const launchFile = launchCfgOf(dataDir, eph ? 'ephemeral' : 'machine', mark); fs.writeFileSync(launchFile, '{}\n');   // the running daemon's launch file
  // r11604 F1 / r11641: `stubborn` — a stand-in that answers the polite signal by a word and keeps running (only the hard signal ends
  // it). TWO SEAMS the scene holds, no timer: it says «ready» only AFTER its handler stands (the world waits for that line, bounded),
  // and «TERM» on its pipe when the polite signal reaches it — hooks.onTerm runs on that line, inside the end's grace
  let stubbornReady = false, termSeen = false, d;
  if (stubborn) {
    d = spawn(process.execPath, ['-e', "process.on('SIGTERM', () => { process.stdout.write('TERM\\n'); }); process.stdout.write('ready\\n'); setInterval(() => { }, 1e9)"], { stdio: ['ignore', 'pipe', 'ignore'] });
    let buf = ''; d.stdout.setEncoding('utf8');
    d.stdout.on('data', (x) => { buf += x; for (let i = buf.indexOf('\n'); i >= 0; i = buf.indexOf('\n')) { const line = buf.slice(0, i); buf = buf.slice(i + 1); if (line === 'ready') stubbornReady = true; else if (line === 'TERM') { termSeen = true; if (hooks.onTerm) hooks.onTerm(); } } });
    const t0 = Date.now(); while (!stubbornReady && Date.now() - t0 < 10000) await pause(20);
  } else d = sleeper();
  await startedAll([d]); const dst = F.procStart(d.pid);   // NO proof
  // 主开发 r11540: a second stand-in the record names as its BROWSER (withBrowser 'start' | 'nostart'); a folder's holder kept for the person (kept)
  const b = withBrowser ? sleeper() : null; if (b) await startedAll([b]); const bst = b ? F.procStart(b.pid) : null;
  const hold = kept ? sleeper() : null; if (hold) await startedAll([hold]);
  const [PX] = await deadPorts(1);
  const pairs = eph ? BPr.browserEnvFor({ browserKey: KEY, variant: BPr.VARIANTS.N, idleMs: 600000 }) : null;
  const profile = eph ? { id: pid0, label: 'Held ' + tag, ephemeral: true, owner: { kind: 'conversation', id: KEY }, dir: null, createdAt: NOW - H } : { id: pid0, label: 'Held ' + tag, dir: prof, createdAt: NOW - 9 * H };
  const rec = preHeld ? { profileId: pid0, ns: `vs-${pid0}`, state: 'stopped', endedAt: Date.now() - MIN, hostId: null, external: false, held: { why: 'a hold an earlier load wrote, naming no process', whose: 'unproven', other: null, at: NOW - H, state: 'ready' } }
    : !recordLive ? { profileId: pid0, ns: `vs-${pid0}`, state: 'stopped', endedAt: Date.now() - MIN, socketDir: run, hostId: null, external: false, ...(eph ? { ephemeral: true, envPairs: pairs } : {}) }
    : { profileId: pid0, ns: `vs-${pid0}`, pid: d.pid, ...(noStart ? {} : { starttime: dst }), state: 'ready', socketDir: run, hostId: null, external: false, cdpUrl: `ws://127.0.0.1:${PX}/devtools/browser/held-${tag}`,
      ...(b ? { browser: withBrowser === 'nostart' ? { pid: b.pid } : { pid: b.pid, starttime: bst } } : {}),
      ...(kind === 'attach' ? { launch: 'attach', displaySession: { id: 'ds-' + tag } } : {}), ...(eph ? { ephemeral: true, envPairs: pairs } : {}) };
  // r11604: `deadLease` — a conversation's lease whose key no live session carries (the reconcile drops it, unless the profile is held)
  const leases = [...(lease ? [{ profileId: pid0, browserKey: KEY, at: NOW - H }] : []), ...(other ? [{ profileId: pid0, browserKey: other, at: NOW - H }] : []), ...(deadLease ? [{ profileId: pid0, browserKey: deadLease, at: NOW - H }] : [])];
  (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), JSON.stringify({ version: 1, profiles: [profile], leases, browsers: { [pid0]: rec } }));
  const dirC = path.join(base, 'chrome'); fs.mkdirSync(dirC, { recursive: true }); fs.writeFileSync(path.join(dirC, 'DevToolsActivePort'), `${PX}\n/devtools/browser/held-${tag}\n`);
  const env = { ...(noMark ? {} : { AGENT_BROWSER_CONFIG: launchFile }), ...(eph ? { AGENT_BROWSER_SESSION: BPr.sessionNameFor(KEY) } : { AGENT_BROWSER_NAMESPACE: `vs-${pid0}`, AGENT_BROWSER_SESSION: `vs-${pid0}` }) };
  const drow = { ...dmn(d.pid, dst, MIN, env), startedAt: Date.now() - 2 * MIN };
  const rows = table === 'silent' ? [drow, { pid: 99012, ppid: d.pid, starttime: dst, argv: ['/usr/bin/google-chrome', `--user-data-dir=${dirC}`] }] : table === 'bare' ? [drow] : [];
  const lines = [], ends = [], stops = [];
  let liveDisplays = kind === 'attach' ? [{ id: 'ds-' + tag, kind: DAm.DISPLAY_FOR_BROWSER, forBrowser: pid0 }] : [];
  const displaySessions = { liveRecords: () => liveDisplays.slice(), stop: async (id) => { stops.push(id); if (hooks.onDisplayStop) hooks.onDisplayStop(id); if (lateStopMs) await pause(lateStopMs); liveDisplays = liveDisplays.filter((x) => x.id !== id); return { ok: true }; } };   // lateStopMs: the stop SETTLES late (r11540 A4); hooks.onDisplayStop: r11604 F3
  const log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
  let clk = Date.now();
  const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
  // 主开发 r11584 R4 / R8: `hooks` — a suite's hand inside a press's later waits (the CLI's close, the pages' answer): the moment the
  // person's answer to the doubt could land a hold
  const runtime = Object.assign(Object.create(rt0), { info: async () => ({ ok: false, active: false, pid: null, raw: { code: 1, error: 'timeout', killed: true } }), closeAll: async () => { if (hooks.onCloseAll) hooks.onCloseAll(); return { ok: true, code: 0, stdout: '', stderr: '' }; } });
  const kk = Kmod.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set([...(lease ? [KEY] : []), ...(other ? [other] : [])]), install: false, log, now: () => clk, tickMs: 3600e3, runtime,
    pageAsk: async () => { if (hooks.onPages) hooks.onPages(); return hooks.pagesAnswer || { list: true, pages: [] }; }, daemonTable: async () => rows, displaySessions, ...(pathReadMs ? { pathReadMs } : {}),
    endIdentity: async (pid, st) => { ends.push(`${pid}:${st}`); if (pid === d.pid) { try { d.kill('SIGKILL'); } catch { } } return 'ended'; } });
  if (hold) kk._lockKept().set(pid0, { pid: hold.pid, start: F.procStart(hold.pid), at: Date.now(), why: 'a suite\'s kept holder of its folder', whose: 'unproven', other: null, dir: eph ? null : prof });   // the keeper's own seam (the door that keeps one is test-hub-mark's)
  if (boot) await kk.boot();
  return { kk, dataDir, pid0, KEY, d, b, bst, dst, lines, ends, stops, launchFile, prof, base,
    R: () => kk._reg().browsers[pid0] || null, stands: () => F.pidAlive(d.pid) && F.sameProcess(d.pid, dst),
    census: async (dt) => { clk += dt; try { return await kk.orphanCensus('tick', clk, { force: true }); } catch (e) { lines.push(`CENSUS-THREW ${e && e.message}`); return null; } },
    advance: (dt) => { clk += dt; },
    stubbornReady: () => stubbornReady, termSeen: () => termSeen,
    close: async () => { kk.shutdown(); for (const c of [d, b, hold]) { if (!c) continue; try { c.kill('SIGKILL'); } catch { } await goneBy(c.pid); } } };
}
{
  // RED of each = the tip: ONE keeper copy whose judge answers nothing (every road that asks it walks as at the tip), and for A1 a copy
  // in which no press waits for the proof's reads
  const KB = keeperCopy('held-judge-blind', [['  function heldFor({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n', '  function heldFor() { return null; }\n  function heldForAsAtTheTip({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n']]);
  const KP = keeperCopy('held-press-no-wait', [
    ["    const pre = !stopping.has(profileId) && !starting.has(profileId) && !!reg.browsers[profileId];\n    if (pre) stopping.add(profileId);\n    try { await pathsReady; } finally { if (pre) stopping.delete(profileId); }\n    { const hh = heldFor({ profileId }); if (hh && !hh.kept && reg.browsers[profileId]) return browserView(reg.browsers[profileId]); }\n", ''],
    ["    await pathsReady;\n    { const hh = heldFor({ profileId }); if (hh && !hh.kept) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId]))); }", "    { const hh = heldFor({ profileId }); if (hh && !hh.kept) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId]))); }"],
    ["    await pathsReady;   // 主开发 r11540 A1: a press waits for this start's proof reads before it asks (a record not judged yet reads live)\n", ''],
    ["    const heldNow = () => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); };", '    const heldNow = () => false;'],
    ["      // 主开发 r11584 R4: the pages' answer was AWAITED after the judge was asked — a hold that landed meanwhile is refused here, nobody told\n      { const hh = heldFor({ profileId }); if (hh && !hh.kept) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId]))); }\n", ''],
    ["    if ((sv && sv.held) || (() => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); })()) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId])));", '    void sv;']]);
  ok(!!KB && !!KP, '⑫ THE RED COPIES formed (each anchor found once): the judge answering nothing; no press waiting');
  const said = (w) => w.lines.filter((l) => /is set aside: never ended here/.test(l)).length;
  // K1 (1): a held record's silent Chrome, a minute and two on
  const k1 = async (Kmod, tag) => { const w = await heldWorld(Kmod, tag, { table: 'silent' }); await w.census(61_000); await w.census(61_000); const r = { held: !!(w.R() && w.R().held), stands: w.stands(), ends: w.ends.slice(), said: said(w), note: (w.R() && w.R().note) || '', threw: w.lines.filter((l) => /CENSUS-THREW/.test(l)) }; await w.close(); return r; };
  const s1 = await k1(K, 's1'), s1r = KB ? await k1(KB, 's1-red') : null;
  ok(s1.held && s1.stands && s1.ends.length === 0 && s1.said === 1 && s1.note === '' && s1.threw.length === 0, '⑫ K1 THE CENSUS: a held record\'s daemon whose Chrome has not answered for a minute and two — neither signalled, REPORTED once (ids only), the row\'s words unchanged', s1);
  ok(gateOf(s1r) && s1r.ends.length > 0 && /its browser daemon was ended/.test(s1r.note), '⑫ K1 RED CONTROL (the tip): the daemon and its Chrome are ended, and «ended» is written onto the held row', s1r);
  // K1 (2): a held record's daemon with no Chrome, at the hub's start
  const k2 = async (Kmod, tag) => { const w = await heldWorld(Kmod, tag, { table: 'bare' }); const r = { held: !!(w.R() && w.R().held), stands: w.stands(), ends: w.ends.slice(), said: said(w) }; await w.close(); return r; };
  const s2 = await k2(K, 's2'), s2r = KB ? await k2(KB, 's2-red') : null;
  ok(s2.held && s2.stands && s2.ends.length === 0 && s2.said === 1, '⑫ K1 THE CENSUS AT A START: a held record\'s daemon with no Chrome, two minutes old, is reported and left — the boot\'s own sweep does not end it', s2);
  ok(gateOf(s2r) && s2r.ends.length > 0, '⑫ K1 RED CONTROL (the tip): the boot\'s sweep ends it', s2r);
  // K1 (3) + K6: a held EPHEMERAL whose conversation is gone — and the reconcile's words for it
  const k3 = async (Kmod, tag) => { const w = await heldWorld(Kmod, tag, { kind: 'ephemeral', table: 'bare' }); const r = { held: !!(w.R() && w.R().held), stands: w.stands(), ends: w.ends.slice(), said: said(w), kept: w.lines.filter((l) => /it is set aside: kept, never stopped or removed here/.test(l)).length, falseWords: w.lines.filter((l) => /stopping it and removing the record/.test(l)).length }; await w.close(); return r; };
  const s3 = await k3(K, 's3'), s3r = KB ? await k3(KB, 's3-red') : null;
  ok(s3.held && s3.stands && s3.ends.length === 0 && s3.said === 1 && s3.kept === 1 && s3.falseWords === 0, '⑫ K1 + K6 A HELD EPHEMERAL whose conversation is gone: its daemon is reported and left; the reconcile says, once, that it is kept — never «stopping it and removing the record»', s3);
  ok(gateOf(s3r) && s3r.ends.length > 0 && s3r.falseWords > 0, '⑫ K1 + K6 RED CONTROL (the tip): ended, and told as stopped and removed', s3r);
  // K2: a held attach record's display across a tick; then the person's End stops it exactly once
  const k4 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach' });
    let threw = null; try { await w.kk.tick(); } catch (e) { threw = String(e && e.message); }
    const afterTick = w.stops.slice(), held = !!(w.R() && w.R().held);
    let end = null; try { end = await w.kk.endHeld(w.pid0); } catch (e) { end = { threw: String(e && e.message) }; }
    try { await w.kk.tick(); } catch (e) { threw = threw || String(e && e.message); }
    const r = { held, afterTick, afterEnd: w.stops.slice(), end: end && (end.ok ? end.ended.map((x) => x.result).join() : end.code || end.threw), threw };
    await w.close(); return r;
  };
  const s4 = await k4(K, 's4'), s4r = KB ? await k4(KB, 's4-red') : null;
  ok(s4.held && s4.afterTick.length === 0 && s4.end === 'ended' && s4.afterEnd.length === 1 && s4.afterEnd[0] === 'ds-s4' && !s4.threw, '⑫ K2 THE DISPLAY: a held attach record\'s display session lives across a tick; the person\'s End ends its browser and then stops that display exactly once', s4);
  ok(gateOf(s4r) && s4r.afterTick.includes('ds-s4-red'), '⑫ K2 RED CONTROL (the tip): the first tick stops the held Chrome\'s display', s4r);
  // K3: Remove refused — the record, its held identities, its launch file and its End all stand
  const k5 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag);
    const v = w.kk.removeVerdict(w.pid0);
    let code = null; try { w.kk.removeProfile(w.pid0); } catch (e) { code = (e && e.code) || String(e && e.message); }
    await pause(50);
    const r = { verdict: v.code, words: String(v.error || '').slice(0, 60), code, held: !!(w.R() && w.R().held), file: fs.existsSync(w.launchFile) };
    let end = null; try { end = await w.kk.endHeld(w.pid0); } catch (e) { end = { code: String(e && e.message) }; }
    r.end = end && (end.ok ? end.ended.map((x) => x.result).join() : end.code);
    await w.close(); return r;
  };
  const s5 = await k5(K, 's5'), s5r = KB ? await k5(KB, 's5-red') : null;
  ok(s5.verdict === 'browser_held' && /was not removed: /.test(s5.words) && s5.code === 'browser_held' && s5.held && s5.file && s5.end === 'ended', '⑫ K3 REMOVE (its one verdict, which DELETE /api/browser/profiles/:id asks too): a held profile is refused by the held refusal\'s code and words — the record, its held identities and its launch file stay, and its End still works', s5);
  ok(gateOf(s5r) && s5r.code !== 'browser_held' && !s5r.held && s5r.end === 'not_held', '⑫ K3 RED CONTROL (the tip): the held record is removed, and the person\'s End finds nothing', s5r);
  // K4: Forget refused before anything moves — no rename, no lineage line, the record stays
  const TRS = require('../src/server/browser-trace.js');
  const k6 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag);
    const tr = TRS.create({ dataDir: w.dataDir, homeDir: ROOT, keeper: w.kk, log: { log() { }, warn() { }, error() { } } });
    let code = null; try { await tr.forgetProfile(w.pid0); } catch (e) { code = (e && e.code) || String(e && e.message); }
    const sibs = fs.readdirSync(w.base).filter((n) => n.startsWith('prof') && n !== 'prof');
    const r = { code, dir: fs.existsSync(w.prof), moved: sibs, held: !!(w.R() && w.R().held) };
    try { tr.shutdown(); } catch { }
    await w.close(); return r;
  };
  const s6 = await k6(K, 's6'), s6r = KB ? await k6(KB, 's6-red') : null;
  ok(s6.code === 'browser_held' && s6.dir && s6.moved.length === 0 && s6.held, '⑫ K4 FORGET: a held profile is refused before anything is written or renamed — its folder where it was, no lineage line, the record kept', s6);
  ok(gateOf(s6r) && s6r.code !== 'browser_held' && (!s6r.dir || s6r.moved.length > 0), '⑫ K4 RED CONTROL (the tip): the held profile\'s folder is moved aside under its running Chrome', s6r);
  // K4: the Delete… door with a lease — the release refuses before any lease is detached
  const k7 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { lease: true });
    let code = null; try { await w.kk.releaseAll(w.pid0); } catch (e) { code = (e && e.code) || String(e && e.message); }
    const r = { code, leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length, held: !!(w.R() && w.R().held) };
    await w.close(); return r;
  };
  const s7 = await k7(K, 's7'), s7r = KB ? await k7(KB, 's7-red') : null;
  ok(s7.code === 'browser_held' && s7.leases === 1 && s7.held, '⑫ K4 THE DELETE… DOOR (it releases first): a held profile with a lease is refused before any lease is detached — the lease still held', s7);
  ok(gateOf(s7r) && s7r.leases === 0, '⑫ K4 RED CONTROL (the tip): the held profile\'s lease is detached', s7r);
  // K6: a held record's restart — the held refusal, and nobody told «restarted»
  const k8 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'ephemeral', other: 'bk-000000e2' });
    const tries = [];
    for (const by of ['user', 'agent']) { let code = null, msg = ''; try { await w.kk.restartProfile(w.pid0, { by, browserKey: 'bk-000000e2' }); } catch (e) { code = (e && e.code) || String(e && e.message); msg = String((e && e.message) || ''); } tries.push({ by, code, msg: msg.slice(0, 50) }); }
    const r = { tries, told: w.lines.filter((l) => /restarted by/.test(l)).length, held: !!(w.R() && w.R().held) };
    await w.close(); return r;
  };
  // r11627: K6's red is a copy that reads NEITHER — the judge blind AND the restart not reading its Stop's own reply (the tip's form)
  const KB6 = keeperCopy('held-judge-blind-restart-blind', [['  function heldFor({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n', '  function heldFor() { return null; }\n  function heldForAsAtTheTip({ profileId = null, pid = null, starttime = null, spare = false } = {}) {\n'], ["    if ((sv && sv.held) || (() => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); })()) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId])));", '    void sv;']]);
  const s8 = await k8(K, 's8'), s8r = KB6 ? await k8(KB6, 's8-red') : null;
  ok(s8.tries.every((x) => x.code === 'browser_held' && /was not restarted: /.test(x.msg)) && s8.told === 0 && s8.held, '⑫ K6 A HELD RECORD\'S RESTART (a person\'s and an agent\'s): the held refusal\'s code, its words naming the restart — nobody told «restarted»', s8);
  ok(gateOf(s8r) && s8r.tries[0].code !== 'browser_held', '⑫ K6 RED CONTROL (the tip): the restart of a held ephemeral goes on as if it were one', s8r);
  // 主开发 r11540 A1: A PROOF STILL PENDING — EVERY PRESS waits for the reads, then asks the judge: the idle Stop, the person's own Stop,
  // the person's and an agent's Restart, the Delete… door's release (its lease kept). RED = no press waits (the train's tip for the
  // person's presses; the agent's restart with no wait at all)
  const k9 = async (Kmod, tag, act, opts = {}) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach', boot: false, ...opts });
    let v = null, code = null;
    try { v = act === 'release' ? await w.kk.releaseAll(w.pid0) : act === 'restart-user' ? await w.kk.restartProfile(w.pid0, { by: 'user' }) : act === 'restart-agent' ? await w.kk.restartProfile(w.pid0, { by: 'agent', browserKey: 'bk-000000e3' }) : await w.kk.stop(w.pid0, { why: act }); }
    catch (e) { code = (e && e.code) || String(e && e.message); }
    await goneBy(w.d.pid, 2000);
    const r = { act, code, stands: w.stands(), held: !!(w.R() && w.R().held), leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length };
    await w.close(); return r;
  };
  const s9 = await k9(K, 's9', 'idle'), s10 = await k9(K, 's10', 'user'), s9u = await k9(K, 's9u', 'restart-user'), s9a = await k9(K, 's9a', 'restart-agent'), s9d = await k9(K, 's9d', 'release', { lease: true });
  ok(s9.stands && s9.held && !s9.code, '⑫ A1 THE IDLE STOP on a pending proof: it waits for the reads, the judge finds the record held — nothing signalled', s9);
  ok(s10.stands && s10.held && !s10.code, '⑫ A1 THE PERSON\'S OWN STOP on a pending proof (r11524\'s «at once» CHANGED): it waits the same bounded reads, then the held row\'s view — nothing signalled', s10);
  ok(s9u.code === 'browser_held' && s9u.stands && s9a.code === 'browser_held' && s9a.stands, '⑫ A1 + A6 A RESTART on a pending proof, the person\'s and an AGENT\'s: each waits for the reads and answers the held refusal — nothing ended, nothing launched', { s9u, s9a });
  ok(s9d.code === 'browser_held' && s9d.leases === 1 && s9d.held, '⑫ A1 THE DELETE… DOOR\'S RELEASE on a pending proof: it waits, the judge refuses — the lease still held', s9d);
  const s10r = KP ? await k9(KP, 's10-red', 'user') : null, s9ur = KP ? await k9(KP, 's9u-red', 'restart-user') : null, s9ar = KP ? await k9(KP, 's9a-red', 'restart-agent') : null, s9dr = KP ? await k9(KP, 's9d-red', 'release', { lease: true }) : null, s9r = KP ? await k9(KP, 's9-red', 'idle') : null;
  ok(gateOf(s10r) && !s10r.stands, '⑫ A1 RED CONTROL (no press waits: the person\'s Stop as at the tip): the browser whose proof was still being read is ended', s10r);
  ok(gateOf(s9r) && !s9r.stands, '⑫ A1 RED CONTROL (no wait): the idle Stop ends it', s9r);
  ok(gateOf(s9ur) && !s9ur.stands, '⑫ A1 RED CONTROL (no wait): the person\'s Restart ends it', s9ur);
  ok(gateOf(s9ar) && s9ar.code !== 'browser_held', '⑫ A6 RED CONTROL (no wait): an agent\'s Restart is not refused as held — the hold was never asked', s9ar);
  ok(gateOf(s9dr) && s9dr.leases === 0, '⑫ A1 RED CONTROL (no wait): the Delete… door\'s release detaches the lease', s9dr);
  // 主开发 r11540 A4: the person's End stops the display ONCE — a tick landing while that stop has not settled leaves it (the hold lifts
  // only after the stop settles). RED = the tip (the stop not awaited, the hold lifted in the same turn: a second stop)
  const KD = keeperCopy('held-display-not-awaited', [['if (!released.length && h.displaySession && h.displaySession.id) await endDisplay({ profileId, displaySession: h.displaySession }', 'if (!released.length && h.displaySession && h.displaySession.id) endDisplay({ profileId, displaySession: h.displaySession }']]);
  const k10 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach', lateStopMs: 400 });
    const endP = w.kk.endHeld(w.pid0);
    const t0 = Date.now(); while (!w.stops.length && Date.now() - t0 < 6000) await pause(10);
    let threw = null; try { await w.kk.tick(); } catch (e) { threw = String(e && e.message); }
    let end = null; try { end = await endP; } catch (e) { end = { threw: String(e && e.message) }; }
    try { await w.kk.tick(); } catch (e) { threw = threw || String(e && e.message); }
    const r = { stops: w.stops.slice(), end: end && (end.ok ? end.ended.map((x) => x.result).join() : end.code || end.threw), threw };
    await w.close(); return r;
  };
  const s11 = await k10(K, 's11'), s11r = KD ? await k10(KD, 's11-red') : null;
  ok(s11.end === 'ended' && s11.stops.length === 1 && !s11.threw, '⑫ A4 THE DISPLAY STOPPED ONCE: a stop that settles late, a tick landing before it settles — still one stop (the hold lifts after the stop)', s11);
  ok(gateOf(s11r) && s11r.stops.length >= 2, '⑫ A4 RED CONTROL (the tip: the stop not awaited, the hold lifted at once): the tick stops that display a second time', s11r);
  // 主开发 r11540 A5: NO HELD ROW IS A DEAD END — (a) a number with no recorded start: the End says it cannot tell while that number
  // lives, and ends the hold once it is gone — then Remove works; (b) no number at all: the row offers its End, which ends the hold
  // 主开发 r11584 R1 / r11585: NO HELD ROW WAITS ON A PROCESS THE HUB CANNOT NAME — a number with no recorded start, living: the End
  // signals nothing, answers «unrecorded», and CLEARS the row; its note says nothing was ended; the number is released onto the record;
  // Remove is not held by it. RED = the tip (40f0c685e: «unrecorded» kept the hold — the row a dead end while that process lives)
  const KN = keeperCopy('held-nostart-kept-as-at-the-tip', [[" || x.result === 'unrecorded')) {", ')) {']]);
  const k11 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { noStart: true });
    const v = ((w.kk.list() || {}).browsers || {})[w.pid0] || {}, held0 = !!(w.R() && w.R().held);   // the PERSON's row view (the panel's list), never the raw record
    const e1 = await w.kk.endHeld(w.pid0), r1 = w.R() || {}, h1 = !!r1.held;
    const rv = w.kk.removeVerdict(w.pid0);
    const r = { held0, endable: !!(v.held && v.held.endable), e1: e1 && e1.ended && e1.ended.map((x) => x.result).join(), cleared: !!(e1 && e1.cleared), h1, released: (r1.released || []).map((x) => x.pid).join(), pid: w.d.pid, note: String(r1.note || ''), stands: w.stands(), removal: rv.ok ? 'ok' : rv.code };
    await w.close(); return r;
  };
  const s12 = await k11(K, 's12'), s12r = KN ? await k11(KN, 's12-red') : null;
  ok(s12.held0 && s12.endable && s12.e1 === 'unrecorded' && s12.cleared && !s12.h1 && s12.released === String(s12.pid) && /nothing was ended/.test(s12.note) && s12.stands && s12.removal === 'ok', '⑫ R1 A NUMBER WITH NO RECORDED START, LIVING: one press CLEARS the row — nothing signalled (it still stands), the End says «unrecorded», the note says nothing was ended, the number is released onto the record, and Remove is not held by it', s12);
  ok(gateOf(s12r) && s12r.held0 && s12r.e1 === 'unrecorded' && s12r.stands && s12r.h1 && s12r.removal === 'browser_held', '⑫ R1 RED CONTROL (the tip): «unrecorded» keeps the hold — the row a dead end, Remove refused, while that process lives', s12r);
  // 主开发 r11585 (a)/(b): A NUMBER ALONE IS NEVER ENOUGH TO END, AND IT IS ENOUGH TO SPARE — the released number's daemon (its launch mark
  // names the profile, no record of this hub names it) is REPORTED by two censuses, never ended; once that number is read gone, the
  // guard ends and the mark is the census's again. RED = a judge with no spare (the census ends it at once)
  const KR = keeperCopy('held-released-not-spared', [['      if (spare && r && r.released && releasedLive(r)) return { profileId, released: r.released };\n', '']]);
  const k20 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { noStart: true, table: 'bare' });
    const held0 = !!(w.R() && w.R().held);
    const e = await w.kk.endHeld(w.pid0);
    const c1 = await w.census(61_000), c2 = await w.census(61_000);
    const before = { ends: w.ends.slice(), stands: w.stands(), released: !!(w.R() && w.R().released), reported: [c1, c2].every((c) => c && c.reported.some((x) => x.pid === w.d.pid)) };
    try { w.d.kill('SIGKILL'); } catch { } await goneBy(w.d.pid);
    await w.census(61_000);
    const r = { held0, end: e && e.ended && e.ended.map((x) => x.result).join(), before, after: { released: !!(w.R() && w.R().released), ended: w.ends.includes(`${w.d.pid}:${w.dst}`) } };
    await w.close(); return r;
  };
  const s21 = await k20(K, 's21'), s21r = KR ? await k20(KR, 's21-red') : null;
  ok(s21.held0 && s21.end === 'unrecorded' && s21.before.ends.length === 0 && s21.before.stands && s21.before.released && s21.before.reported && !s21.after.released && s21.after.ended, '⑫ R1 (a)/(b) THE RELEASED NUMBER SPARES, NEVER ENDS: two censuses report its profile\'s daemon and end nothing; once that number is read gone the guard ends — the mark is the census\'s again', s21);
  ok(gateOf(s21r) && s21r.held0 && s21r.end === 'unrecorded' && s21r.before.released && s21r.before.ends.length > 0, '⑫ R1 RED CONTROL (a judge with no spare): the census ends the daemon of the number the person\'s End released', s21r);
  const KE = keeperCopy('held-endable-by-number', [['endable: !remote /* 主开发 r11540 A5: a held row ALWAYS offers its End — with no identity it ends the hold (nothing it names can be shown alive); 主开发 r12468 (A): never on a paired machine\'s record (Delete, the record only) */, ', 'endable: Number.isInteger(h.pid) || !!(h.browser && Number.isInteger(h.browser.pid)), ']]);   // stale-pins: kept — the red's planted form is the End as it was offered at the train's tip
  const k12 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { preHeld: true });
    const v = ((w.kk.list() || {}).browsers || {})[w.pid0] || {}, held0 = !!(w.R() && w.R().held);   // the PERSON's row view (the panel's list), never the raw record
    const e = await w.kk.endHeld(w.pid0), rv = w.kk.removeVerdict(w.pid0);
    const r = { held0, endable: !!(v.held && v.held.endable), end: e && (e.ok ? `ok ${e.ended.length}` : e.code), after: !!(w.R() && w.R().held), removal: rv.ok ? 'ok' : rv.code };
    await w.close(); return r;
  };
  const s13 = await k12(K, 's13'), s13r = KE ? await k12(KE, 's13-red') : null;
  ok(s13.held0 && s13.endable && s13.end === 'ok 0' && !s13.after && s13.removal !== 'browser_held', '⑫ A5 A HOLD THAT NAMES NO PROCESS: its row OFFERS its End, which ends the hold — then Remove works', s13);
  ok(gateOf(s13r) && !s13r.endable, '⑫ A5 RED CONTROL (the tip: End offered only with a number): no End on that row — a dead end', s13r);
  // 主开发 r11540 A6: THE KEPT HOLDER's form on each road that asks the judge — the census reports its profile's daemon, Remove, the
  // release and Forget refuse; and the retire keeps a kept holder's ephemeral (A2: never handed to the retire, one true line)
  const k13 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { recordLive: false, kept: true, table: 'bare', lease: true });
    const rv = w.kk.removeVerdict(w.pid0);
    let rel = null; try { await w.kk.releaseAll(w.pid0); } catch (e) { rel = (e && e.code) || String(e && e.message); }
    const tr = TRS.create({ dataDir: w.dataDir, homeDir: ROOT, keeper: w.kk, log: { log() { }, warn() { }, error() { } } });
    let fg = null; try { await tr.forgetProfile(w.pid0); } catch (e) { fg = (e && e.code) || String(e && e.message); }
    try { tr.shutdown(); } catch { }
    const r = { ends: w.ends.slice(), said: said(w), removal: rv.ok ? 'ok' : rv.code, rel, fg, leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length, dir: fs.existsSync(w.prof) };
    await w.close(); return r;
  };
  const s14 = await k13(K, 's14'), s14r = KB ? await k13(KB, 's14-red') : null;
  ok(s14.ends.length === 0 && s14.said === 1 && s14.removal === 'browser_held' && s14.rel === 'browser_held' && s14.fg === 'browser_held' && s14.leases === 1 && s14.dir, '⑫ A6 A KEPT HOLDER of the profile\'s folder: the census reports its daemon and ends nothing; Remove, the release and Forget each refuse by the held code — the lease and the folder stand', s14);
  ok(gateOf(s14r) && s14r.ends.length > 0, '⑫ A6 RED CONTROL (the judge answering nothing): the census ends that profile\'s daemon', s14r);
  const k14 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'ephemeral', recordLive: false, kept: true });
    const r = { kept: w.lines.filter((l) => /it is set aside: kept, never stopped or removed here/.test(l)).length, falseWords: w.lines.filter((l) => /stopping it and removing the record/.test(l)).length, label: w.lines.filter((l) => /Held s15/.test(l) && /not removed|was not removed/.test(l)).length, still: !!w.kk._reg().profiles.find((x) => x.id === w.pid0) };
    await w.close(); return r;
  };
  const s15 = await k14(K, 's15'), s15r = KB ? await k14(KB, 's15-red') : null;
  ok(s15.kept === 1 && s15.falseWords === 0 && s15.label === 0 && s15.still, '⑫ A2 A KEPT HOLDER\'S EPHEMERAL is not handed to the retire: one true line (ids only), never «stopping it and removing the record», no line built from the refusal\'s sentence, the record kept', s15);
  ok(gateOf(s15r) && (s15r.falseWords > 0 || !s15r.still), '⑫ A2 RED CONTROL (the judge answering nothing): told as stopped and removed', s15r);
  // 主开发 r11540 A6: the judge BY IDENTITY — a daemon with NO launch mark matched to a held record by number and start (reported, said
  // once); the held browser's own identity; a start recorded as a number against one read as text
  const k15 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { table: 'silent', noMark: true, withBrowser: 'start' });
    await w.census(61_000); await w.census(61_000);
    const q = (pid, st) => !!w.kk.heldFor({ pid, starttime: st });
    const r = { held: !!(w.R() && w.R().held), said: said(w), ends: w.ends.slice(), byText: q(w.d.pid, String(w.dst)), byNumber: q(w.d.pid, Number(w.dst)), browser: q(w.b.pid, String(w.bst)), browserNum: q(w.b.pid, Number(w.bst)), other: q(w.d.pid, Number(w.dst) + 1) };
    await w.close(); return r;
  };
  const s16 = await k15(K, 's16'), s16r = KB ? await k15(KB, 's16-red') : null;
  ok(s16.held && s16.said === 1 && s16.ends.length === 0 && s16.byText && s16.byNumber && s16.browser && s16.browserNum && !s16.other, '⑫ A6 THE JUDGE BY IDENTITY: a daemon with NO launch mark is matched to the held record by its number and start (reported, said once); the held browser\'s own identity too; a start as a number or as text the same; another start is not the record\'s', s16);
  ok(gateOf(s16r) && s16r.said === 0 && !s16r.byText, '⑫ A6 RED CONTROL (the judge answering nothing): the held daemon is not known as held', s16r);
  // 主开发 r11540 A6: AN END THAT ENDS ONE HELD PROCESS AND NOT ANOTHER — the hold stays and its display stays (across a tick)
  // r11584 R1: the browser with no start is RELEASED (the hold lifts), and its display stays — spared by the reconcile with the number
  const KS = keeperCopy('held-display-on-any-end', [["      if (ended.every((x) => x.result === 'ended' || x.result === 'gone' || x.result === 'unproven' || x.result === 'unrecorded')) {\n", "      if (h.displaySession && h.displaySession.id) await endDisplay({ profileId, displaySession: h.displaySession }, 'any end');\n      if (ended.every((x) => x.result === 'ended' || x.result === 'gone' || x.result === 'unproven' || x.result === 'unrecorded')) {\n"]]);
  const KRD = keeperCopy('held-display-not-spared', [['      if (heldFor({ profileId: d.forBrowser, spare: true })) continue;', '      if (heldFor({ profileId: d.forBrowser })) continue;']]);   // stale-pins: kept — the red's planted form is the reconcile as it asked at the unit's tip (no spare)
  const k16 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach', withBrowser: 'nostart' });
    const e = await w.kk.endHeld(w.pid0);
    let threw = null; try { await w.kk.tick(); } catch (x) { threw = String(x && x.message); }
    const r = { end: e && e.ended && e.ended.map((x) => x.result).join(), held: !!(w.R() && w.R().held), released: ((w.R() || {}).released || []).map((x) => x.pid).includes(w.b.pid), stops: w.stops.slice(), threw };
    await w.close(); return r;
  };
  const s17 = await k16(K, 's17'), s17r = KS ? await k16(KS, 's17-red') : null, s17d = KRD ? await k16(KRD, 's17-red-spare') : null;
  ok(s17.end === 'ended,unrecorded' && !s17.held && s17.released && s17.stops.length === 0 && !s17.threw, '⑫ A6 + R1 AN END THAT ENDS ONE HELD PROCESS, THE OTHER WITH NO START: the row clears, that browser\'s number is released — and its display stays (across a tick: the reconcile spares it with the number)', s17);
  ok(gateOf(s17r) && s17r.end === 'ended,unrecorded' && s17r.stops.length > 0, '⑫ A6 RED CONTROL (a display stopped at any End): the display of a browser that may still run goes', s17r);
  ok(gateOf(s17d) && s17d.end === 'ended,unrecorded' && s17d.released && s17d.stops.length > 0, '⑫ R1 RED CONTROL (the display reconcile with no spare): the tick stops the display the released number may still run on', s17d);
  // 主开发 r11540 A6: BOTH ROUTES DRIVEN — the profile's DELETE and the Forget with its release (the Delete… door), over a held profile
  // with a lease: each answers the held code; the lease, the record and the folder stand
  const express = require('express');
  const BRr = require('../src/routes/browser.js'), BTr = require('../src/routes/browser-trace.js');
  const k17 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { lease: true });
    const tr = TRS.create({ dataDir: w.dataDir, homeDir: ROOT, keeper: w.kk, log: { log() { }, warn() { }, error() { } } });
    BRr.setup({ keeper: w.kk }); BTr.setup({ keeper: w.kk, trace: tr, releaseProfile: (id) => w.kk.releaseAll(id), pinGuard: () => null, unpinProfile: () => ({ cleared: 0 }) });
    const app = express(); app.use(express.json()); app.use(BRr.router); app.use(BTr.router);
    const srv = await new Promise((res) => { const s0 = app.listen(0, '127.0.0.1', () => res(s0)); });
    const at = `http://127.0.0.1:${srv.address().port}/api/browser/profiles/${w.pid0}`;
    const call = async (url, method, body) => { try { const r0 = await fetch(url, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); let j = null; try { j = await r0.json(); } catch { } return { status: r0.status, code: j && j.code }; } catch (e) { return { status: 0, code: String(e && e.message) }; } };
    const del = await call(at, 'DELETE', {}), fg = await call(at + '/forget', 'POST', { release: true, unpin: true });
    const r = { del, fg, leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length, held: !!(w.R() && w.R().held), dir: fs.existsSync(w.prof) };
    await new Promise((res) => srv.close(res)); try { tr.shutdown(); } catch { }
    await w.close(); return r;
  };
  const s18 = await k17(K, 's18'), s18r = KB ? await k17(KB, 's18-red') : null;
  ok(s18.del.code === 'browser_held' && s18.fg.code === 'browser_held' && s18.leases === 1 && s18.held && s18.dir, '⑫ A6 BOTH ROUTES, DRIVEN: DELETE /api/browser/profiles/:id and the Forget with its release answer the held code — the lease, the record and the folder stand', s18);
  ok(gateOf(s18r) && s18r.fg.code !== 'browser_held' && s18r.leases === 0, '⑫ A6 RED CONTROL (the judge answering nothing): the Delete… door releases the lease and goes on', s18r);
  // 主开发 r11550 P1: THE READ AT THE PRESS is the house's own judge of a living number — on a system whose process file system does
  // not answer, a LIVING number with no recorded start reads «unrecorded» and the hold stands. RED = the A5 read by path (no such file:
  // «gone» — the hold lifts over a living process)
  const factsNoProc = path.join(ROOT, 'facts-noproc.js');
  fs.writeFileSync(factsNoProc, absReq(editAnchor(fs.readFileSync(path.join(SRCDIR, 'browser-facts.js'), 'utf8'), /\/proc\//g, '/proc-not-here/', 'src/browser-facts.js', 'all'), SRCDIR));
  const keeperNoProc = (name, patches = []) => {
    let ks = fs.readFileSync(path.join(SRCDIR, 'server/browser-keeper.js'), 'utf8');
    for (const [a, b] of patches) { if (!ks.includes(a)) return null; ks = editAnchor(ks, a, b, 'src/server/browser-keeper.js'); }
    const f = path.join(ROOT, `keeper-${name}.js`); fs.writeFileSync(f, absReq(ks, path.join(SRCDIR, 'server'), { '../browser-facts.js': factsNoProc })); return require(f);
  };
  const KNP = keeperNoProc('noproc'), KNPr = keeperNoProc('noproc-path-read', [["    return F.pidAlive(pid) ? 'unrecorded' : 'gone';", "    const r = await boundedRead(fs.promises.stat(`/proc-not-here/${pid}`));\n    return r && r.e && r.e.code === 'ENOENT' ? 'gone' : 'unrecorded';"]]);
  const k18 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { noStart: true });
    const held0 = !!(w.R() && w.R().held);
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { threw: String(x && x.message) }; }
    const r = { held0, end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code || e.threw), held: !!(w.R() && w.R().held), released: !!(w.R() && w.R().released), stands: w.stands() };
    await w.close(); return r;
  };
  ok(!!KNP && !!KNPr, '⑫ P1 THE COPIES formed: the keeper over a facts module whose process file system does not answer; the same with the A5 read by path');
  const s19 = KNP ? await k18(KNP, 's19') : null, s19r = KNPr ? await k18(KNPr, 's19-red') : null;
  ok(!!s19 && s19.held0 && s19.end === 'unrecorded' && !s19.held && s19.released && s19.stands, '⑫ P1 + R1 THE READ AT THE PRESS on a system whose process file system does not answer: a LIVING number with no recorded start is «unrecorded» — never signalled; the row clears and its number is RELEASED (spared)', s19);
  ok(gateOf(s19r) && s19r.held0 && s19r.stands && s19r.end === 'gone' && !s19r.held && !s19r.released, '⑫ P1 RED CONTROL (the A5 read by path): «gone» over a living process — the hold lifts with NO number released, nothing spared', s19r);
  // 主开发 r11550 P2: A GRANT TAKEN AWAY WHILE THE PROFILE IS HELD — its lease stays while held (the re-judge skips a held profile) and is
  // released when the hold ends (its leases judged again at the lift, once). RED = no judge at the lift
  const KL = keeperCopy('held-no-rejudge-at-lift', [["try { rejudgeLeases(id, 'its hold ended'); } catch (e) {", 'try { void id; } catch (e) {']]);
  const k19 = async (Kmod, tag) => {
    const BPr = require('../src/browser-profiles.js'), OTHER = 'bk-000000ee';
    const w = await heldWorld(Kmod, tag, { lease: true });
    let nar = null; try { w.kk.updateProfile(w.pid0, { use: { mode: 'only', who: [{ kind: 'session', key: OTHER }] }, base: BPr.useStamp(w.kk.profile(w.pid0)) }, { knownKeys: [OTHER] }); } catch (e) { nar = (e && e.code) || String(e && e.message); }
    await pause(30);
    const whileHeld = w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length;
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { threw: String(x && x.message) }; }
    await pause(80);
    const r = { nar, whileHeld, end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code || e.threw), held: !!(w.R() && w.R().held), after: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length };
    await w.close(); return r;
  };
  const s20 = await k19(K, 's20'), s20r = KL ? await k19(KL, 's20-red') : null;
  ok(!s20.nar && s20.whileHeld === 1 && s20.end === 'ended' && !s20.held && s20.after === 0, '⑫ P2 A GRANT TAKEN AWAY WHILE HELD: the lease stays while the profile is held, and is released when the person\'s End lifts the hold (judged again there, once)', s20);
  ok(gateOf(s20r) && s20r.after === 1, '⑫ P2 RED CONTROL (no judge at the lift): the lease the grant no longer admits stays after the hold ends', s20r);
  // ═══ 主开发 r11584 / r11585 — THE FOLLOW's legs (R1 (c), R2, R3, R4, R5, R7, R8), each with its red ═══
  const HMKm = require('../src/hub-mark.js'), HMm = require('../src/browser-human.js');
  // a hold LANDING in a press's later wait (the person's answer to the doubt: applyStagedNow holds a record whose identity it staged —
  // r11584 R8's answer from the code): the suite lays the record back first (as the release does), then holds it at the hook
  // r11644: a stand-in's end is read from ITS OWN HANDLE — its exit and the signal that ended it (bounded); null = it did not exit
  const exitOf = (c, ms) => (c.exitCode !== null || c.signalCode !== null ? Promise.resolve({ code: c.exitCode, sig: c.signalCode }) : Promise.race([new Promise((r) => c.once('exit', (code, sig) => r({ code, sig }))), pause(ms).then(() => null)]));
  const unhold = (rec) => { const h = rec.held; delete rec.held; for (const k of HMKm.HELD_FIELDS) if (h[k] !== undefined) rec[k] = h[k]; if (h.state !== undefined) rec.state = h.state; if (h.endedAt !== undefined) rec.endedAt = h.endedAt; else delete rec.endedAt; };
  const rehold = (rec) => { if (rec && !rec.held) HMKm.holdRecord(rec, { why: 'a suite\'s answer to the doubt, landing in a press\'s wait', whose: 'another', other: null, at: Date.now() }); };
  // a LIVING holder of a folder: its command line names the folder, the folder's lock names it (this machine, its number)
  const folderHolder = async (dir) => {
    const c = spawn(process.execPath, ['-e', 'setInterval(() => { }, 1e9)', '--', `--user-data-dir=${dir}`], { stdio: 'ignore' });
    await startedAll([c]);
    try { fs.unlinkSync(path.join(dir, 'SingletonLock')); } catch { }
    fs.symlinkSync(`${os.hostname()}-${c.pid}`, path.join(dir, 'SingletonLock'));
    return c;
  };
  // R2: ONE END AT A TIME — a second press while the first End waits for its display's stop answers «running» and acts on nothing
  const KR2 = keeperCopy('held-two-ends', [["    if (endingHeld.has(profileId)) return { ok: false, code: 'end_running', error: 'its End is already running — nothing more was done' };\n", '']]);
  const k21 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach', lateStopMs: 400 });
    const p1 = w.kk.endHeld(w.pid0); let e1Done = false; p1.then(() => { e1Done = true; }, () => { e1Done = true; });
    const t0 = Date.now(); while (!w.stops.length && Date.now() - t0 < 6000) await pause(10);
    const during = w.stops.length === 1 && !e1Done;   // r11644: the scene formed — the first End is inside its display's stop
    let e2 = null; try { e2 = await w.kk.endHeld(w.pid0); } catch (x) { e2 = { code: String(x && x.message) }; }
    let e1 = null; try { e1 = await p1; } catch (x) { e1 = { code: String(x && x.message) }; }
    await pause(50);
    const r = { during, e1: e1 && (e1.ok ? e1.ended.map((x) => x.result).join() : e1.code), e2: e2 && (e2.ok ? `ok ${e2.ended.map((x) => x.result).join()}` : e2.code), stops: w.stops.slice(), held: !!(w.R() && w.R().held) };
    await w.close(); return r;
  };
  const s22 = await k21(K, 's22'), s22r = KR2 ? await k21(KR2, 's22-red') : null;
  ok(s22.during && s22.e1 === 'ended' && s22.e2 === 'end_running' && s22.stops.length === 1 && !s22.held, '⑫ R2 ONE END AT A TIME: a second press while the first End waits for its display\'s stop is answered «running» and acts on nothing — the display stopped once', s22);
  ok(gateOf(s22r) && s22r.during && (s22r.stops.length >= 2 || /^ok/.test(String(s22r.e2))), '⑫ R2 RED CONTROL (no mark asked at the press): the second press passes the held check and acts again', s22r);
  // R3 (THE LAW): A KEPT HOLDER's HOLD LIFTS ONLY WHERE ITS END PROVED IT GONE — the folder's lock now names ANOTHER living holder: the End
  // answers «not ended», THAT holder is the one kept (its own End), and the Delete door (Remove, Forget) still refuses
  // r11641: the red takes away EVERY wall in front of it — the drop before the read and the re-keep (R3, as at the tip) AND F2's folder door
  // at Remove (r11604), which would keep that living holder again and refuse
  const KR3 = keeperCopy('held-kept-dropped-first', [["    endingKept.add(profileId);\n", "    endingKept.add(profileId); lockKept.delete(profileId);\n"], ["      else if ((r === 'changed' || r === 'unproven') && p && p.dir && d === p.dir && lockKept.get(profileId) === k) {", '      else if (false) {'], ["    { const fd = folderDoor(id); if (!fd.ok) return { ok: false, code: fd.code, error: fd.error, ...(fd.endable ? { endable: true } : {}) }; }\n", '']]);
  const k22 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { recordLive: false, kept: true });
    const c = await folderHolder(w.prof);
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { code: String(x && x.message) }; }
    const heldAfter = !!w.kk.heldFor({ profileId: w.pid0 });   // r11641: the judge itself, right after the End, before any door reads again
    const kept = w.kk._lockKept().get(w.pid0) || null, rv = w.kk.removeVerdict(w.pid0);
    const tr = TRS.create({ dataDir: w.dataDir, homeDir: ROOT, keeper: w.kk, log: { log() { }, warn() { }, error() { } } });
    let fg = null; try { await tr.forgetProfile(w.pid0); } catch (x) { fg = (x && x.code) || String(x && x.message); }
    try { tr.shutdown(); } catch { }
    const r = { end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code), heldAfter, keptPid: kept ? kept.pid === c.pid : false, removal: rv.ok ? 'ok' : rv.code, fg, dir: fs.existsSync(w.prof), holder: F.pidAlive(c.pid) };
    try { c.kill('SIGKILL'); } catch { } await goneBy(c.pid);
    await w.close(); return r;
  };
  const s23 = await k22(K, 's23'), s23r = KR3 ? await k22(KR3, 's23-red') : null;
  ok(s23.end === 'changed' && s23.heldAfter && s23.keptPid && s23.removal === 'browser_held' && s23.fg === 'browser_held' && s23.dir && s23.holder, '⑫ R3 A KEPT HOLDER\'S END THAT DID NOT END (the lock names another living holder): the hold stands — THAT holder is kept (its own End), Remove and Forget refuse, the folder stays, nothing signalled', s23);
  ok(gateOf(s23r) && s23r.end === 'changed' && s23r.holder && !s23r.heldAfter && s23r.removal === 'ok', '⑫ R3 RED CONTROL (the tip: the kept hold dropped before the lock is read; and no folder door at Remove): the judge reads the profile free while a living browser holds its folder, and Remove passes', s23r);
  // R1 (c) / r11585: THE DELETE… DOOR READS THE FOLDER FIRST — a stopped profile (no hold) whose folder a living process holds: the
  // Forget route with its release answers profile_locked before anything is released or moved; the holder is kept for its own End
  const KF = keeperCopy('delete-door-no-lock-read', [['    if (!p || !p.dir || p.host) return { ok: true };\n', '    return { ok: true };\n']]);
  const k23 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { recordLive: false, lease: true });
    const c = await folderHolder(w.prof);
    const tr = TRS.create({ dataDir: w.dataDir, homeDir: ROOT, keeper: w.kk, log: { log() { }, warn() { }, error() { } } });
    BTr.setup({ keeper: w.kk, trace: tr, releaseProfile: (id) => w.kk.releaseAll(id), pinGuard: () => null, unpinProfile: () => ({ cleared: 0 }) });
    const app = express(); app.use(express.json()); app.use(BTr.router);
    const srv = await new Promise((res) => { const s0 = app.listen(0, '127.0.0.1', () => res(s0)); });
    let fg = null; try { const r0 = await fetch(`http://127.0.0.1:${srv.address().port}/api/browser/profiles/${w.pid0}/forget`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ release: true, unpin: true }) }); let j = null; try { j = await r0.json(); } catch { } fg = { status: r0.status, code: j && j.code, endable: !!(j && j.endable) }; } catch (x) { fg = { status: 0, code: String(x && x.message) }; }
    await new Promise((res) => srv.close(res));
    const sibs = fs.readdirSync(w.base).filter((n) => n.startsWith('prof') && n !== 'prof');
    const kept = w.kk._lockKept().get(w.pid0) || null;
    const r = { fg, leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length, dir: fs.existsSync(w.prof), moved: sibs, kept: kept ? kept.pid === c.pid : false, holder: F.pidAlive(c.pid), still: !!w.kk.profile(w.pid0) };
    try { tr.shutdown(); } catch { }
    try { c.kill('SIGKILL'); } catch { } await goneBy(c.pid);
    await w.close(); return r;
  };
  const s24 = await k23(K, 's24'), s24r = KF ? await k23(KF, 's24-red') : null;
  ok(s24.fg.status === 409 && s24.fg.code === 'profile_locked' && s24.fg.endable && s24.leases === 1 && s24.dir && s24.moved.length === 0 && s24.kept && s24.holder && s24.still, '⑫ R1 (c) THE DELETE… DOOR READS THE FOLDER FIRST: a living holder of the folder — refused profile_locked before any lease is released or anything moved; the holder kept for its own End, never signalled', s24);
  ok(gateOf(s24r) && s24r.holder && (s24r.moved.length > 0 || !s24r.dir) && s24r.leases === 0, '⑫ R1 (c) RED CONTROL (no lock read at the door): the lease is released and the folder moved aside under its living holder', s24r);
  // R4: A «RESTARTED» CARD ONLY FOR A RESTART THAT HAPPENED — a hold landing while an agent's restart waits for the pages' answer, or while
  // the person's restart's Stop waits on the CLI's close: the held refusal, nobody told «restarted». RED = the tip (no ask after the waits)
  const KR4 = keeperCopy('held-restart-card-as-at-the-tip', [
    ["      // 主开发 r11584 R4: the pages' answer was AWAITED after the judge was asked — a hold that landed meanwhile is refused here, nobody told\n      { const hh = heldFor({ profileId }); if (hh && !hh.kept) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId]))); }\n", ''],
    ["    if ((sv && sv.held) || (() => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); })()) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId])));", '    void sv;']]);
  const k24 = async (Kmod, tag, by) => {
    const hooks = {};
    const w = await heldWorld(Kmod, tag, { kind: 'ephemeral', other: 'bk-000000e2', hooks });
    unhold(w.R()); let landed = false;
    if (by === 'agent') { hooks.pagesAnswer = { list: false, error: 'a suite: the page list did not answer' }; hooks.onPages = () => { landed = true; rehold(w.R()); }; }
    else hooks.onCloseAll = () => { landed = true; rehold(w.R()); };
    let code = null; try { await w.kk.restartProfile(w.pid0, { by, browserKey: by === 'agent' ? 'bk-000000e2' : null }); } catch (e) { code = (e && e.code) || String(e && e.message); }
    const r = { by, landed, code, told: w.lines.filter((l) => /restarted by/.test(l)).length, held: !!(w.R() && w.R().held), stands: w.stands() };
    await w.close(); return r;
  };
  const s25 = await k24(K, 's25', 'agent'), s26 = await k24(K, 's26', 'user');
  const s25r = KR4 ? await k24(KR4, 's25-red', 'agent') : null, s26r = KR4 ? await k24(KR4, 's26-red', 'user') : null;
  ok(s25.landed && s26.landed && s25.code === 'browser_held' && s25.told === 0 && s25.held && s25.stands && s26.code === 'browser_held' && s26.told === 0 && s26.held && s26.stands, '⑫ R4 A HOLD LANDING IN A RESTART\'S WAIT (an agent\'s: the pages\' answer; the person\'s: its Stop\'s close): the held refusal, nobody told «restarted», nothing ended', { s25, s26 });
  ok(gateOf(s25r) && gateOf(s26r) && s25r.landed && s26r.landed && s25r.told > 0 && s26r.told > 0, '⑫ R4 RED CONTROL (the tip): the Stop acted on nothing, and the other holders are told «restarted» all the same', { s25r, s26r });
  // r11627: THE STOP's OWN REPLY STAYS IN THE RESTART's REFUSAL — a hold lifted right after the Stop returned its held view (a proof landing,
  // the doubt's reply: another continuation of the same turn), the judge then says free: the restart still refuses (nothing was stopped),
  // nobody told «restarted». RED = the judge alone. (A seam copy lays the lift between the Stop's return and the restart's next line)
  const KSR = keeperCopy('held-restart-lift-after-stop', [["    { const hh = heldFor({ profileId }); if (hh && !hh.kept && reg.browsers[profileId]) return browserView(reg.browsers[profileId]); }\n    const rec = reg.browsers[profileId];", "    if (globalThis.__holdAtStop) globalThis.__holdAtStop(); { const hh = heldFor({ profileId }); if (hh && !hh.kept && reg.browsers[profileId]) { const v0 = browserView(reg.browsers[profileId]); if (globalThis.__liftAfterStop) globalThis.__liftAfterStop(); return v0; } }\n    const rec = reg.browsers[profileId];"]]);
  const KSRr = keeperCopy('held-restart-lift-after-stop-judge-alone', [["    { const hh = heldFor({ profileId }); if (hh && !hh.kept && reg.browsers[profileId]) return browserView(reg.browsers[profileId]); }\n    const rec = reg.browsers[profileId];", "    if (globalThis.__holdAtStop) globalThis.__holdAtStop(); { const hh = heldFor({ profileId }); if (hh && !hh.kept && reg.browsers[profileId]) { const v0 = browserView(reg.browsers[profileId]); if (globalThis.__liftAfterStop) globalThis.__liftAfterStop(); return v0; } }\n    const rec = reg.browsers[profileId];"], ["    if ((sv && sv.held) || (() => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); })()) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId])));", "    { const hh = heldFor({ profileId }); if (hh && !hh.kept) throw namedError('browser_held', B.heldRefusalText(p.label, 'restarted', heldWordsOf(reg.browsers[profileId]))); }"]]);
  const k35 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'ephemeral', other: 'bk-000000e2' });
    unhold(w.R());   // the record not held when the restart asks first
    let landed = false, lifted = false;
    globalThis.__holdAtStop = () => { globalThis.__holdAtStop = null; landed = true; rehold(w.R()); };   // a hold landing as its Stop asks the judge
    globalThis.__liftAfterStop = () => { globalThis.__liftAfterStop = null; lifted = true; unhold(w.R()); };   // …and lifted right after the Stop's held reply
    let code = null; try { await w.kk.restartProfile(w.pid0, { by: 'user' }); } catch (e) { code = (e && e.code) || String(e && e.message); }
    globalThis.__liftAfterStop = null; globalThis.__holdAtStop = null;
    const r = { formed: landed && lifted, code, told: w.lines.filter((l) => /restarted by/.test(l)).length };
    await w.close(); return r;
  };
  ok(!!KSR && !!KSRr, '⑫ r11627 THE SEAM COPIES formed (a hold lifted between the Stop\'s held reply and the restart\'s next line)');
  const s37 = KSR ? await k35(KSR, 's37') : null, s37r = KSRr ? await k35(KSRr, 's37-red') : null;
  ok(!!s37 && s37.formed && s37.code === 'browser_held' && s37.told === 0, '⑫ r11627 THE STOP\'S OWN REPLY STAYS IN THE RESTART\'S REFUSAL: the hold lifted right after the Stop returned its held view — the judge says free, the restart still refuses (nothing was stopped), nobody told «restarted»', s37);
  ok(gateOf(s37r) && s37r.formed && s37r.code !== 'browser_held' && s37r.told > 0, '⑫ r11627 RED CONTROL (the judge alone): the restart goes on after a Stop that stopped nothing, and the other holders are told «restarted»', s37r);
  // R5: AN ANSWER SAYS WHAT WAS DONE — the manager's stop and the human session's quit on a held row: never «freed», never «stopped»
  const KR5 = keeperCopy('held-answers-as-at-the-tip', [
    ["    if (sv && sv.held) { stopOutcomes.delete(profileId); return { freed: false, why: 'set aside: VibeSpace could not prove it started this browser — the person decides on its row' }; }\n", ''],
    ["    if (b && b.held) return { stopped: false, held: true, browser: b, conversations };\n", '']]);
  const k25 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag);
    let m = null; try { m = await w.kk.managerStop(w.pid0); } catch (e) { m = { threw: (e && e.code) || String(e && e.message) }; }
    let q = null; try { q = await w.kk.quitHuman(HMm.humanKeyFor(w.pid0)); } catch (e) { q = { threw: (e && e.code) || String(e && e.message) }; }
    const r = { freed: m && m.freed, why: m && String(m.why || '').slice(0, 40), stopped: q && q.stopped, held: !!(w.R() && w.R().held), stands: w.stands() };
    await w.close(); return r;
  };
  const s27 = await k25(K, 's27'), s27r = KR5 ? await k25(KR5, 's27-red') : null;
  ok(s27.freed === false && /set aside/.test(s27.why) && s27.stopped === false && s27.held && s27.stands, '⑫ R5 THE ANSWERS SAY WHAT WAS DONE: the manager\'s stop and the quit on a held row answer not freed, not stopped — the Stop acted on nothing', s27);
  ok(gateOf(s27r) && s27r.held && (s27r.freed === true || s27r.stopped === true), '⑫ R5 RED CONTROL (the tip): «freed» / «stopped» answered for a Stop that acted on nothing', s27r);
  // R7 (a): A PRESS WHILE A PROOF's READ NEVER ANSWERS returns within the reads' bound (a path read bounded at 300 ms here). RED = a read
  // with no bound: the press waits for ever
  const KNA = keeperCopy('held-read-never-answers', [['await boundedRead(HMK.helperWitness(pid, f))', 'await boundedRead((globalThis.__neverReadReached = true, new Promise(() => { })))']]);
  const KNAr = keeperCopy('held-read-never-answers-unbounded', [['await boundedRead(HMK.helperWitness(pid, f))', 'await boundedRead((globalThis.__neverReadReached = true, new Promise(() => { })))'], ['if (credit >= ms && tick) {', 'if (false && tick) {']]);
  const k26 = async (Kmod, tag) => {
    globalThis.__neverReadReached = false;
    const w = await heldWorld(Kmod, tag, { kind: 'attach', boot: false, pathReadMs: 300 });
    const t0 = Date.now();
    const v = await Promise.race([w.kk.stop(w.pid0, { why: 'user' }).then((x) => ({ view: x }), (e) => ({ threw: (e && e.code) || String(e && e.message) })), pause(4000).then(() => ({ timeout: true }))]);
    const r = { reached: !!globalThis.__neverReadReached, ms: Date.now() - t0, timeout: !!v.timeout, threw: v.threw || null, held: !!(w.R() && w.R().held), stands: w.stands() };
    await w.close(); return r;
  };
  ok(!!KNA && !!KNAr, '⑫ R7 THE COPIES formed: a proof\'s path read that never answers; the same with the reads\' bound taken out');
  const s28 = KNA ? await k26(KNA, 's28') : null, s28r = KNAr ? await k26(KNAr, 's28-red') : null;
  ok(!!s28 && s28.reached && !s28.timeout && !s28.threw && s28.held && s28.stands, '⑫ R7 (a) A PRESS WHILE A PROOF\'S READ NEVER ANSWERS: the person\'s Stop returns within the reads\' bound — the record judged held, nothing signalled', s28);
  ok(gateOf(s28r) && s28r.reached && s28r.timeout, '⑫ R7 (a) RED CONTROL (a read with no bound): the press waits for ever', s28r);
  // R7 (b): a SECOND Stop, a Start and a Delete pressed during a Stop's wait — each waits the same reads, then the judge: nothing acts
  const k27 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach', boot: false, lease: true });
    const code = (pr) => pr.then((x) => (x && x.held ? 'held view' : 'acted'), (e) => (e && e.code) || String(e && e.message));
    const pendingAtPress = !(w.R() && w.R().held);   // r11644: the scene formed — the proof not read yet when the four presses come
    const [a1, a2, a3, a4] = await Promise.all([code(w.kk.stop(w.pid0, { why: 'user' })), code(w.kk.stop(w.pid0, { why: 'user' })), code(w.kk.start(w.pid0)), code(w.kk.releaseAll(w.pid0))]);
    const ex = await exitOf(w.d, 2000);
    const r = { pendingAtPress, exit: ex, a1, a2, a3, a4, stands: w.stands(), held: !!(w.R() && w.R().held), leases: w.kk._reg().leases.filter((l) => l.profileId === w.pid0).length };
    await w.close(); return r;
  };
  const s29 = await k27(K, 's29'), s29r = KP ? await k27(KP, 's29-red') : null;
  ok(s29.pendingAtPress && !s29.exit && s29.a1 === 'held view' && s29.a2 === 'held view' && s29.a3 === 'browser_held' && s29.a4 === 'browser_held' && s29.stands && s29.held && s29.leases === 1, '⑫ R7 (b) A SECOND STOP, A START AND A DELETE during a Stop\'s wait: each waits the same reads and asks the judge — the row\'s view, the held refusals; nothing ended, the lease kept', s29);
  ok(gateOf(s29r) && s29r.pendingAtPress && !!s29r.exit && !!s29r.exit.sig, '⑫ R7 (b) RED CONTROL (no press waits): the browser whose proof was still being read is ended', s29r);
  // R8 (the answer from the code: the person's answer to the doubt CAN newly hold a record a Stop is acting on): a hold landing while the
  // Stop waits on the CLI's close — the Stop asks again and acts on nothing more: no display stopped, no «stopped» stamped or said
  const KR8 = keeperCopy('held-stop-asks-once', [['    const heldNow = () => { const hh = heldFor({ profileId }); return !!(hh && !hh.kept); };', '    const heldNow = () => false;']]);
  const k28 = async (Kmod, tag) => {
    const hooks = {};
    const w = await heldWorld(Kmod, tag, { kind: 'attach', hooks });
    let landed = false; unhold(w.R()); hooks.onCloseAll = () => { landed = true; rehold(w.R()); };
    let v = null; try { v = await w.kk.stop(w.pid0, { why: 'user' }); } catch (e) { v = { threw: (e && e.code) || String(e && e.message) }; }
    const rec = w.R() || {};
    const r = { landed, view: !!(v && v.held), threw: (v && v.threw) || null, held: !!rec.held, stoppedBy: rec.stoppedBy || null, said: w.lines.filter((l) => /" stopped \(user\)/.test(l)).length, stops: w.stops.slice(), stands: w.stands() };
    await w.close(); return r;
  };
  const s30 = await k28(K, 's30'), s30r = KR8 ? await k28(KR8, 's30-red') : null;
  ok(s30.landed && s30.view && !s30.threw && s30.held && !s30.stoppedBy && s30.said === 0 && s30.stops.length === 0 && s30.stands, '⑫ R8 A HOLD LANDING IN A STOP\'S LATER WAIT: the Stop asks again after its wait and acts on nothing more — the held row\'s view, no display stopped, nothing stamped or said «stopped»', s30);
  ok(gateOf(s30r) && s30r.landed && (s30r.stoppedBy === 'user' || s30r.said > 0 || s30r.stops.length > 0 || !!s30r.threw), '⑫ R8 RED CONTROL (the Stop asks once, before its waits): it stamps and says «stopped» on a record that became held', s30r);
  // ═══ 主开发 r11604 — THE AMEND's legs (F1, F2, F3, F5; R8 at two more points; the reconcile's held lease, driven), each with its red ═══
  // F1 + R8 (after the attach road's end): A SIGNAL SEQUENCE STOPS AT THE HOLD — a stand-in that ignores SIGTERM; the hold lands in the
  // end's grace: no SIGKILL follows, and the Stop asks again right after that end and stops (no display stopped, the tail owed). REDS:
  // the end with no ask before its hard signal (the stand-in is killed); the Stop that asks once, before its waits (killed, and stamped).
  // (The ask right after the end alone has no red of its own: once held, the record's fields are moved, so every later act there is a
  // no-op or stands after a later ask — said in the line)
  const KF1 = keeperCopy('held-hard-signal-after-hold', [["    if (heldNow && same() && heldNow()) return 'held';\n", '']]);
  const KR8a = KR8;
  const k29 = async (Kmod, tag, { red = false } = {}) => {
    const hooks = {};
    const w = await heldWorld(Kmod, tag, { kind: 'attach', stubborn: true, hooks });
    unhold(w.R());
    // r11641 / r11644: the hold lands ON the stand-in's own word that the polite signal came (a seam, never a time); it is landed inside
    // the end's grace when the stand-in still lives at that moment
    let landed = false, aliveAtLanding = false;
    hooks.onTerm = () => { if (!landed) { landed = true; aliveAtLanding = w.stands(); rehold(w.R()); } };
    let v = null; try { v = await w.kk.stop(w.pid0, { why: 'user' }); } catch (e) { v = { threw: (e && e.code) || String(e && e.message) }; }
    const r = { formed: w.stubbornReady() && w.termSeen() && landed, aliveAtLanding, view: !!(v && v.held), threw: (v && v.threw) || null, held: !!(w.R() && w.R().held), stands: w.stands(), handleClean: w.d.exitCode === null && w.d.signalCode === null, stops: w.stops.slice(), owed: !!(w.R() && w.R().stopOwed) };
    if (red) r.exit = await exitOf(w.d, 10000);   // the reds: the stand-in's own exit, as its handle reports it
    await w.close(); return r;
  };
  // r11641: a scene whose seams never came is NOT FORMED — said by name, never a cross (and never a green)
  const formedOr = (r, name) => { if (r && r.formed) return true; console.log(`  · NOT FORMED: ${name} — the stand-in's «ready» or its «TERM» never came, so no hold landed in the end's grace`, r); return false; };
  ok(!!KF1 && !!KR8a, '⑫ F1 THE COPIES formed: the end with no ask before its hard signal; the Stop that asks once');
  const s31 = await k29(K, 's31'), s31r = KF1 ? await k29(KF1, 's31-red', { red: true }) : null, s31a = KR8a ? await k29(KR8a, 's31-red-after-end', { red: true }) : null;
  // r11644: THE GREEN reads, in order: the scene formed (both words), the hold landed inside the grace, NO hard signal (it stands, read by
  // its handle), the Stop's held view, no display stopped, the tail owed. THE REDS: formed and landed, THEN the hard signal by the stand-in's
  // own exit (its handle: ended by SIGKILL)
  if (formedOr(s31, 'F1 + R8 (the product)')) ok(s31.aliveAtLanding && s31.stands && s31.handleClean && s31.view && !s31.threw && s31.held && s31.stops.length === 0 && s31.owed, '⑫ F1 + R8 A HOLD LANDING IN THE END\'S GRACE (on the stand-in\'s word that the polite signal came, while it lives): NO hard signal (it stands, its handle reports no exit), the Stop asks again and answers its held view — no display stopped, the tail owed for the End', s31);
  if (formedOr(s31r, 'F1 red (no ask before the hard signal)')) ok(gateOf(s31r) && s31r.aliveAtLanding && s31r.held && !!s31r.exit && s31r.exit.sig === 'SIGKILL', '⑫ F1 RED CONTROL (no ask before the hard signal): the scene formed and the hold landed, THEN SIGKILL — the stand-in\'s own handle reports it ended by the hard signal', s31r);
  if (formedOr(s31a, 'R8 red (the Stop asks once)')) ok(gateOf(s31a) && s31a.aliveAtLanding && s31a.held && !!s31a.exit && s31a.exit.sig === 'SIGKILL', '⑫ R8 RED CONTROL (the Stop asks once, before its waits — its end asks nothing either): the scene formed and the hold landed, THEN SIGKILL by its handle', s31a);
  // R8 (after the reap): a hold landing in the reap (a seam copy places the landing there) — nothing stamped or said. RED = the Stop with
  // no ask after the reap nor after the sweep (the sweep itself asks before each signal, F1: the stamp is what shows)
  const KSEAM = keeperCopy('held-reap-seam', [["        const rr = await reapOrphan(rec, 'the stop');", "        const rr = await (async () => { if (globalThis.__heldReapHook) await globalThis.__heldReapHook(); return reapOrphan(rec, 'the stop'); })();"]]);
  const KSEAMr = keeperCopy('held-reap-seam-no-ask', [["        const rr = await reapOrphan(rec, 'the stop');", "        const rr = await (async () => { if (globalThis.__heldReapHook) await globalThis.__heldReapHook(); return reapOrphan(rec, 'the stop'); })();"], ["      if (heldNow()) return heldStop(LIVE_OWED);   // r11584 R8: the reap\n", ''], ["      if (heldNow()) return heldStop(LIVE_OWED);   // r11584 R8: the sweep — nothing is stamped on a record held now\n", '']]);
  const k30 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { kind: 'attach' });
    let landed = false; unhold(w.R()); globalThis.__heldReapHook = async () => { landed = true; rehold(w.R()); };
    let v = null; try { v = await w.kk.stop(w.pid0, { why: 'user' }); } catch (e) { v = { threw: (e && e.code) || String(e && e.message) }; }
    globalThis.__heldReapHook = null;
    const rec = w.R() || {};
    const r = { landed, view: !!(v && v.held), held: !!rec.held, stoppedBy: rec.stoppedBy || null, said: w.lines.filter((l) => /" stopped \(user\)/.test(l)).length, owed: !!rec.stopOwed };
    await w.close(); return r;
  };
  ok(!!KSEAM && !!KSEAMr, '⑫ R8 THE SEAM COPIES formed (a hold landing in the reap)');
  const s32 = KSEAM ? await k30(KSEAM, 's32') : null, s32r = KSEAMr ? await k30(KSEAMr, 's32-red') : null;
  ok(!!s32 && s32.landed && s32.view && s32.held && !s32.stoppedBy && s32.said === 0 && s32.owed, '⑫ R8 A HOLD LANDING IN THE REAP: the Stop asks after it and stops — nothing stamped or said «stopped»; what it owes is written', s32);
  ok(gateOf(s32r) && s32r.landed && (s32r.stoppedBy === 'user' || s32r.said > 0), '⑫ R8 RED CONTROL (no ask after the reap nor the sweep): «stopped» stamped and said on a record that became held', s32r);
  // F3: A STOP THAT A HOLD INTERRUPTED LEAVES NOTHING FOR GOOD — the hold lands after the daemon's end (at its display's stop); the person's
  // End lifts the hold and finishes what the Stop owed: the stopped word reaches the conversations, nothing is owed after. RED = an End
  // that does not finish it
  const KF3 = keeperCopy('held-end-leaves-owed', [["        if (rec.stopOwed) await finishOwed(rec, 'the person\\'s End');", '        void 0;']]);
  const k31 = async (Kmod, tag) => {
    const hooks = {};
    const w = await heldWorld(Kmod, tag, { kind: 'attach', hooks, lease: true });
    const evs = []; const off = w.kk.onLease((ev) => { if (ev && ev.kind === 'browser-stopped' && ev.profileId === w.pid0) evs.push(ev); });
    unhold(w.R()); hooks.onDisplayStop = () => { hooks.onDisplayStop = null; rehold(w.R()); };
    let v = null; try { v = await w.kk.stop(w.pid0, { why: 'user' }); } catch (e) { v = { threw: (e && e.code) || String(e && e.message) }; }
    const mid = { view: !!(v && v.held), held: !!(w.R() && w.R().held), owed: !!(w.R() && w.R().stopOwed), words: evs.length, stands: w.stands() };
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { code: String(x && x.message) }; }
    await pause(30);
    const r = { mid, end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code), held: !!(w.R() && w.R().held), owed: !!(w.R() && w.R().stopOwed), words: evs.length, stands: w.stands() };
    try { off(); } catch { }
    await w.close(); return r;
  };
  const s33 = await k31(K, 's33'), s33r = KF3 ? await k31(KF3, 's33-red') : null;
  ok(s33.mid.view && s33.mid.held && s33.mid.owed && s33.mid.words === 0 && !s33.mid.stands && !s33.held && !s33.owed && s33.words === 1 && !s33.stands, '⑫ F3 A STOP A HOLD INTERRUPTED, THEN THE END: the hold landed after the daemon\'s end (nothing more done, the tail owed); the person\'s End lifts the hold and finishes it — the stopped word said once, nothing owed after', s33);
  ok(gateOf(s33r) && s33r.mid.view && s33r.mid.owed && s33r.owed && s33r.words === 0, '⑫ F3 RED CONTROL (an End that does not finish it): the tail of that Stop is owed for good — no stopped word', s33r);
  // F2: REMOVE READS THE FOLDER's DOOR — a stopped profile whose folder a living process holds: removeVerdict and the DELETE route refuse
  // profile_locked (the holder kept with its own End); the record and its launch file stay. RED = Remove with no folder door
  const KF2 = keeperCopy('remove-no-folder-door', [["    { const fd = folderDoor(id); if (!fd.ok) return { ok: false, code: fd.code, error: fd.error, ...(fd.endable ? { endable: true } : {}) }; }\n", '']]);
  const k32 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { recordLive: false });
    const c = await folderHolder(w.prof);
    BRr.setup({ keeper: w.kk });
    const app = express(); app.use(express.json()); app.use(BRr.router);
    const srv = await new Promise((res) => { const s0 = app.listen(0, '127.0.0.1', () => res(s0)); });
    let del = null; try { const r0 = await fetch(`http://127.0.0.1:${srv.address().port}/api/browser/profiles/${w.pid0}`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: '{}' }); let j = null; try { j = await r0.json(); } catch { } del = { status: r0.status, code: j && j.code, endable: !!(j && j.endable) }; } catch (x) { del = { status: 0, code: String(x && x.message) }; }
    await new Promise((res) => srv.close(res));
    await pause(50);
    const kept = w.kk._lockKept().get(w.pid0) || null, rv = w.kk.profile(w.pid0) ? w.kk.removeVerdict(w.pid0) : { ok: false, code: 'gone' };
    const r = { verdict: rv.ok ? 'ok' : rv.code, del, still: !!w.kk.profile(w.pid0), file: fs.existsSync(w.launchFile), kept: kept ? kept.pid === c.pid : false, holder: F.pidAlive(c.pid) };
    try { c.kill('SIGKILL'); } catch { } await goneBy(c.pid);
    await w.close(); return r;
  };
  const s34 = await k32(K, 's34'), s34r = KF2 ? await k32(KF2, 's34-red') : null;
  ok(s34.del.status === 409 && s34.del.code === 'profile_locked' && s34.del.endable && s34.kept && s34.verdict === 'browser_held' && s34.still && s34.file && s34.holder, '⑫ F2 REMOVE READS THE FOLDER\'S DOOR: a living holder of the folder — the DELETE route refuses profile_locked, the holder kept with its own End (the verdict then reads it held); the record and its launch file stay', s34);
  ok(gateOf(s34r) && s34r.holder && s34r.del.status === 200 && !s34r.still, '⑫ F2 RED CONTROL (Remove with no folder door): the record goes under a living holder of its folder', s34r);
  // F5: A KEPT HOLDER WHOSE NUMBER IS NOW ANOTHER PROCESS IS READ AGAIN — its End answers «unproven» (the start changed): the lock read
  // again through the one door; nothing living holds the folder for it now, so the entry drops and Remove works. RED = the tip (the entry
  // stays and every End answers the same)
  const KF5 = keeperCopy('kept-unproven-stays', [["      else if ((r === 'changed' || r === 'unproven') && p && p.dir && d === p.dir && lockKept.get(profileId) === k) {", "      else if (r === 'changed' && p && p.dir && d === p.dir && lockKept.get(profileId) === k) {"]]);   // stale-pins: kept — the red's planted form is the follow's own (98dbca3f8): «unproven» kept the entry
  const k33 = async (Kmod, tag) => {
    const w = await heldWorld(Kmod, tag, { recordLive: false, kept: true });
    const k0 = w.kk._lockKept().get(w.pid0); k0.start = `${k0.start}9`;   // the kept identity's start is another's now: the number is another process
    try { fs.unlinkSync(path.join(w.prof, 'SingletonLock')); } catch { }
    fs.symlinkSync(`${os.hostname()}-${k0.pid}`, path.join(w.prof, 'SingletonLock'));   // the lock names that number (a process that does not name this folder)
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { code: String(x && x.message) }; }
    const rv = w.kk.removeVerdict(w.pid0);
    const r = { end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code), kept: w.kk._lockKept().has(w.pid0), removal: rv.ok ? 'ok' : rv.code };
    await w.close(); return r;
  };
  const s35 = await k33(K, 's35'), s35r = KF5 ? await k33(KF5, 's35-red') : null;
  ok(s35.end === 'unproven' && !s35.kept && s35.removal === 'ok', '⑫ F5 A KEPT HOLDER WHOSE NUMBER IS ANOTHER PROCESS NOW: the End answers «unproven» and reads the lock again — nothing living holds the folder for it, the entry drops, Remove works', s35);
  ok(gateOf(s35r) && s35r.end === 'unproven' && s35r.kept && s35r.removal === 'browser_held', '⑫ F5 RED CONTROL (the tip): the entry stays — every End answers the same, the profile held for good', s35r);
  // R6 (b), driven: a dead conversation's lease on a HELD profile is kept by the reconcile; once the person's End lifts the hold, the
  // reconcile judges it again and drops it (after its grace). RED = the reconcile with no ask (dropped at the start under a held record)
  const KRL = keeperCopy('reconcile-drops-held-lease', [['      if (d.lease.profileId && heldFor({ profileId: d.lease.profileId })) { heldKept.push(d); continue; }\n', '']]);
  const k34 = async (Kmod, tag) => {
    const BPr = require('../src/browser-profiles.js');
    const w = await heldWorld(Kmod, tag, { deadLease: 'bk-0000dea1' });
    const n = () => w.kk._reg().leases.filter((l) => l.profileId === w.pid0 && l.browserKey === 'bk-0000dea1').length;
    const whileHeld = n(), held0 = !!(w.R() && w.R().held);
    let e = null; try { e = await w.kk.endHeld(w.pid0); } catch (x) { e = { code: String(x && x.message) }; }
    for (let i = 0; i < 2; i++) { w.advance(BPr.LEASE_DROP_GRACE_MS + 1000); try { await w.kk.tick(); } catch { } }
    const r = { held0, whileHeld, end: e && (e.ended ? e.ended.map((x) => x.result).join() : e.code), held: !!(w.R() && w.R().held), after: n() };
    await w.close(); return r;
  };
  const s36 = await k34(K, 's36'), s36r = KRL ? await k34(KRL, 's36-red') : null;
  ok(s36.held0 && s36.whileHeld === 1 && s36.end === 'ended' && !s36.held && s36.after === 0, '⑫ R6 (b) DRIVEN: a dead conversation\'s lease on a held profile is kept while held; after the End lifts the hold the reconcile judges it again and drops it', s36);
  ok(gateOf(s36r) && s36r.held0 && s36r.whileHeld === 0, '⑫ R6 (b) RED CONTROL (the reconcile with no ask): the lease of a held profile is dropped at the start, its tabs revoked under the held browser', s36r);
}

// ═══ ⑪ r11816 L1 — DESIGN B ON THE REAL ROAD (主开发 r11816): the keeper's real census (orphanCensus over the real process-table reader),
// the real identity module and the real ladder (endProcess: SIGTERM, SIGKILL after 5 s, each on the number and start read again) — no
// table seam, no identity seam, no end seam. THE FENCE: every process this scene can signal is one it started and holds — the reader is
// scoped to its own stand-ins (F.daemonRows' `pids`: no other process's command line, start or environment is read), and ownership needs
// the plain file of this scene's own scratch data folder. Four children of this suite (/bin/sleep, none with a driver or a Chrome): a lease
// daemon of a profile with no living browser (ended at the second census), one of a profile whose browser stand-in LIVES (kept at both),
// a profile's OWN session daemon (never signalled), that browser stand-in (never a daemon row). At its end the suite ends what is left
// by the handles it holds ═══
console.log('— ⑪ r11816 L1: design B on the real road (the real census, the real identity module, the real ladder; the suite\'s own stand-ins)');
{
  const Js = JSON.stringify;
  const base = path.join(ROOT, 'l1-real'), dataDir = path.join(base, 'data'), cfg = path.join(dataDir, 'browser-env'); fs.mkdirSync(cfg, { recursive: true });
  const plain = path.join(cfg, 'machine.json');   // the keeper's plain file of THIS scratch data folder: nothing else on the machine names it
  const leaseStandIn = (ns, session) => spawn('/bin/sleep', ['300'], { argv0: 'agent-browser-linux-x64', env: { AGENT_BROWSER_DAEMON: '1', AGENT_BROWSER_CONFIG: plain, AGENT_BROWSER_NAMESPACE: ns, AGENT_BROWSER_SESSION: session }, stdio: 'ignore' });
  const dA = leaseStandIn('vs-bp-000000f6', 'vs-bk-000000a6');   // its profile has no living browser ⇒ kept at the first census, ended at the second
  const dB = leaseStandIn('vs-bp-000000f7', 'vs-bk-000000a7');   // its profile's browser stand-in LIVES ⇒ kept at both
  const dC = leaseStandIn('vs-bp-000000f8', 'vs-bp-000000f8');   // a profile's OWN session (session = namespace) ⇒ never signalled
  const br = spawn('/bin/sleep', ['300'], { stdio: 'ignore' });   // bp-000000f7's browser: recorded by its number and start, read by the identity module
  const kids = [dA, dB, dC, br], exits = new Map();
  for (const k of kids) k.on('exit', (code, sig) => exits.set(k.pid, sig || `exit ${code}`));
  let kk = null;
  try {
    await startedAll(kids);
    const st = Object.fromEntries(kids.map((k) => [k.pid, F.procStart(k.pid)]));
    const stands = (k) => F.pidAlive(k.pid) && F.sameProcess(k.pid, st[k.pid]);
    const recOf = (n, extra = {}) => ({ profileId: `bp-000000f${n}`, ns: `vs-bp-000000f${n}`, pid: 4194399, starttime: 4242, state: 'stopped', stoppedBy: 'idle', endedAt: NOW - H, hostId: null, external: false, ...extra });
    (landedU5b(), fs).writeFileSync(path.join(dataDir, 'browser-profiles.json'), Js({ version: 1, leases: [], profiles: [6, 7, 8].map((n) => ({ id: `bp-000000f${n}`, label: 'Real ' + n, dir: path.join(base, 'prof-f' + n), createdAt: NOW - 9 * H })),
      browsers: { 'bp-000000f6': recOf(6), 'bp-000000f7': recOf(7, { browser: { pid: br.pid, starttime: st[br.pid] } }) } }));
    const lines = [], log = { log: (l) => lines.push(l), warn: (l) => lines.push(l), error: (l) => lines.push(l) };
    const own = kids.map((k) => k.pid);
    const rt0 = F.createBrowserRuntime({ env: { PATH: path.join(ROOT, 'nobin') } });
    kk = K.create({ dataDir, homeDir: ROOT, env: () => ({ PATH: path.join(ROOT, 'nobin'), HOME: ROOT }), liveKeys: () => new Set(), install: false, log, tickMs: 3600e3, runtime: Object.create(rt0), socketDirBase: path.join(ROOT, 's'),
      daemonTable: () => F.daemonRows({ pids: own }) });   // THE REAL READER, scoped to this suite's stand-ins
    kk.browserOf('bp-000000f6');   // the registry loaded
    const pidsOf = (xs) => (xs || []).map((x) => x.pid);
    let clk = Date.now();
    const c1 = await kk.orphanCensus('the suite', clk, { force: true });
    const formed = !!c1 && pidsOf(c1.kept).includes(dA.pid) && pidsOf(c1.kept).includes(dB.pid) && pidsOf(c1.ended).length === 0 && kids.every(stands);
    clk += 2 * MIN;
    const c2 = await kk.orphanCensus('the suite', clk, { force: true });
    await goneBy(dA.pid, 3000);
    for (let i = 0; i < 100 && !exits.has(dA.pid); i++) await pause(20);   // its handle's own word on how it ended
    const r = { formed, c1: c1 && { kept: pidsOf(c1.kept), reported: pidsOf(c1.reported), ended: pidsOf(c1.ended) }, c2: c2 && { kept: pidsOf(c2.kept), reported: pidsOf(c2.reported), ended: (c2.ended || []).map((x) => `${x.pid}:${x.result}`) },
      aExit: exits.get(dA.pid) || null, bStands: stands(dB), cStands: stands(dC), brStands: stands(br), pids: { dA: dA.pid, dB: dB.pid, dC: dC.pid, br: br.pid },
      line: lines.find((l) => l.includes(`the driver daemon pid ${dA.pid} of bp-000000f6 `)) || '' };
    ok(r.formed, '⑪ r11816 L1 FORMED: the real census read the suite\'s stand-ins — both lease daemons kept at its first pass, nothing ended, every stand-in alive by its number and start', r);
    ok(r.formed && !!r.c2 && Js(r.c2.ended) === Js([`${dA.pid}:ended`]) && r.aExit === 'SIGTERM' && /: its profile has no living browser — ended \(seen by the suite\)$/.test(r.line.replace(/^\[browser\] /, '')) && r.bStands && r.cStands && r.brStands && !(r.c2.ended || []).some((x) => x.startsWith(`${dB.pid}:`) || x.startsWith(`${dC.pid}:`)),
      '⑪ r11816 L1 THE REAL ROAD: the lease daemon of a profile with no living browser is ended at the second census by the real ladder (its own handle reads SIGTERM) and journaled by its ids; the one whose profile\'s browser lives is kept; a profile\'s own session daemon and the browser stand-in are never signalled', r);
  } finally {
    try { if (kk) kk.shutdown(); } catch { /* shut */ }
    for (const k of kids) { try { k.kill('SIGKILL'); } catch { /* gone */ } }
    for (const k of kids) await goneBy(k.pid, 2000);
  }
}

}   // r10093: the heavy twin's guard ends here

console.log(`\n${fail ? '✗' : '✓'} ${KEEPER_SCENES ? 'test-browser-orphans-keeper' : 'test-browser-orphans'}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
