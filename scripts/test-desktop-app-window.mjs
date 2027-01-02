#!/usr/bin/env node
// DESKTOP-APP WINDOW — end to end in headless chrome against a worktree server
// with a REAL Xvfb + x11vnc (docs/design-desktop-apps.zh.md §6 row 4, P8-1,
// 2026-09-13): the launch dialog (⚙ → Desktop apps… = the `desktopApps.open`
// command) → a `desktop-app` window appears with the app's label → its noVNC
// canvas is NOT all black → a SECOND browser client sees the same window
// (layout sync replays the openSpec; both stream one display) → SIGKILL the
// server + reboot ⇒ the session is ADOPTED and the window reconnects (the
// status chip reads "vnc-display (xpra not on PATH)" on this box) → Stop ⇒ the
// window closes itself with a toast (round 3 A2), and no X/x11vnc survives. Also the singleton Desktop
// window still opens through the shared component and bridge — its chip says
// what THIS box can produce: 'Connected' when an Xvnc-style server is on PATH
// (this box has Xtigervnc since 2026-09-21 — the old "no Xvnc here" note was
// stale and the leg quietly adopted whatever held :7/5901), the server's own
// "no VNC server installed" text when none is, and the leg names which.
//
// THE SINGLETON'S NAMES + SHUTDOWN (2026-09-25, the heavy RED on 69720f2b:
// this leg read `null` twice). The worktree server gets PER-RUN
// VIBESPACE_VNC_DISPLAY/_PORT (scratch.mjs vncEnv — never the machine-global
// :7/5901 every run and the owner's production instance shared; a keeper's
// `-displayfd` Xvfb can hold :7 itself). With an Xvnc on PATH the legs prove the
// singleton runs on THIS run's names, that a SIGTERMed throwaway server stops
// the Xvnc it started (and its session with it), and — CONTROL — that a patched
// server copy without the shutdown hook (scripts/mutant-copy.mjs) leaves it
// running; the suite then ends it by evidence (our display + port + cwd).
//
// THE LAUNCH DIALOG'S GEOMETRY (2026-09-14, the owner's picture reproduced at
// 1000×800@2x): a body min-width of 760px inside `.dialog`'s fixed 440px +
// overflow:hidden clipped the right half, and the UA's focus scroll-into-view
// on the Command input scrolled `.dialog` itself by 308px — the title
// off-left, ✕ mid-header, the Applications column a 64px sliver. The suite
// checked NO geometry, which is why it shipped green. Now every fresh open at
// 1000×800, 777×800 and 480×640 is MEASURED (computed rects in the page): the
// dialog does not scroll sideways, the title is hit-testable, ✕ sits in the
// dialog's right 48px, the first card label lies inside its card, the two
// Advanced columns each keep ≥ 38 % of the dialog when two are shown — and the
// LATENT squeeze (three nowrap Recent entries turned 1fr/1fr into 126/692) is
// seeded and asserted too. Plus the catalog-first redo: the intro line (also
// in zh), a card click that launches with a visible launching state, the
// Advanced disclosure closed by default and persisted open across a reload.
// §S LANE APP-LAUNCH-SINGLETON (fleet inc-mv7hxc2n-2cvr, .268): two fixture apps WITNESSED in the scratch HOME (a .desktop
// each — "Single Fixture", a singleton like Chrome: a second start hands over to the first through a lock file and exits 0;
// "Blink Fixture", which exits 0 at once). An AGENT starts Single (its session token on the launch route) and leaves no
// viewer ⇒ its card says "Running on :N · started by agent session …" and lists that instance with Open / Close (no "Open
// another" — it runs once); the card's press OPENS it (no second record); the Desktop picker lists it under "Running apps";
// a second start through the old door is handed over ⇒ its window stays with the sentence and "Open the one running on :N"
// (which opens the first); Close on the card stops it; Blink launched from its card ⇒ its window says it ended as it
// started (no door: nothing else runs it) and the card says it on the next open — en at 1400×900, zh at 390×844.
// VS_UI_SHOTS_DIR=<dir> saves 2x PNGs of each measured state there.
// §E DESKTOP LANE E (docs/design-desktop-apps-seamless §3.6): the ⋯ on the vnc-display rung carries "Share with
// agent…" / "Ask an agent to take control…" (and no xpra-only rows), the share dialog lists the live agent + the Task
// Group, checking shares (the chip appears at once, its tooltip naming who), Pixels switches the mode (the chip names
// it), the taskbar menu opens the same dialog, unchecking revokes (the chip goes); the ask dialog has "Wake it now"
// off by default and a refused send is a toast; the launcher's "Share with agents" row picks a group + Pixels, the
// launch carries it to the new window, it is remembered per app, and after a reload an untouched row proposes it —
// SAYING so before the click (lane E verify): the app's card names the remembered share, the row does not read
// "Hidden", only that app's card carries a chip, and the launch is toasted with what it applied. LANE E VERIFY R2
// (M2): the remembered Task Group deleted before a third launch ⇒ the card chip and the toast say "(not in the list
// now)" — the picker's own words — never the remembered name as if the group were there.
// SKIPs without chrome / Xvfb / x11vnc. Worktree-isolated (own data/, a
// scratch HOME, VIBESPACE_SKIP_AGENT_HOOKS=1), free ports, per-pid names.
// Run: node scripts/test-desktop-app-window.mjs
import { execSync, execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { freePorts, scratch, scratchHome, ONBOARDED_SOURCE, vncEnv, CHROME_STORE, CHROME_QUIET, withoutVendorKeys, CSP_REPORTS_ENV, endRootedProcesses, relayBroadcastJs } from './scratch.mjs';
// B-1279 / B-442c (主开发 r12768, slice B1): WHAT THE HUB STARTED, ENDED BY IDENTITY — while the hub still lives (the lineage of
// what it started holds), every process of the run rooted in the hub's roots is ended through the shared end (scratch.mjs
// endRootedProcesses: the run's lineage, the session keeper by its socket under the root, the device agent by its birth record);
// a second end finds none standing. Its red: the first end names the hub itself (a hub killed first leaves what it started with
// no lineage to the run). The exit's cleanup ends the roots first too (a crash's or a signal's road); every end it had stays.
const endsOf = (roots) => roots.filter(Boolean).flatMap((r) => { try { return endRootedProcesses(r); } catch (e) { console.error(`  the shared end of ${r}: ${e && e.message}`); return []; } });
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9478): THE ONE SCRUB of every hub and Chrome this suite starts
import zhDict from '../src/lib/i18n-zh.js';
import { verdictOf, gateOf } from './lib/check.mjs';
import { desktopFilesOf, dropFiles } from './lib/listens-of.mjs';
import { heldEnds } from './lib/held-ends.mjs';   // B-a2fc (主开发 r16009): the answer of an end is read
import { idOf, endId, endIdsGraced } from './lib/ends-by-identity.mjs';   // 主开发 r5980: a process is signalled only by its pid AND its start time
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const VNC_ENV = await vncEnv(); // per-run singleton-Desktop display + port for every server this suite boots (never the machine-global :7/5901 — test-architecture §57)
// P8-2 (2026-09-21): xpra is wired and wins the default ladder when installed; this suite drives the noVNC picture, so the
// worktree server is PINNED to vnc-display through settings `desktop.backendPrefs` (a reorder — nothing falls, the chip reads
// the plain rung). The xpra window is chunk x2's leg.
const XTERM_PRESENT = (process.env.PATH || '').split(':').some((p) => { try { return fs.statSync(p + '/xterm').isFile(); } catch { return false; } });
const XPRA_WHY = null;
const require = createRequire(import.meta.url);

const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = require('../src/desktop-display.js');
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium'].find((p) => fs.existsSync(p));
const facts = await D.hostFacts({});
const APP = ['xmessage', 'xterm', 'xlogo'].map((n) => [n, D.binOnPath(n, { env: process.env })]).find(([, p]) => p);
const skipWhy = !CHROME ? 'no chrome/chromium' : !facts.bins.Xvfb ? 'Xvfb not on PATH' : !facts.bins.x11vnc ? 'x11vnc not on PATH' : !APP ? 'no xmessage/xterm/xlogo' : null;
if (skipWhy) { console.log(`SKIP: ${skipWhy}`); process.exit(0); }
const [appName, appBin] = APP;
const appArgs = appName === 'xmessage' ? ['-geometry', '500x300+20+20', '-fg', 'black', '-bg', 'white', 'VIBESPACE DESKTOP APP WINDOW'] : appName === 'xterm' ? ['-geometry', '80x24', '-T', 'vs-window'] : [];
const SHOTS = process.env.VS_UI_SHOTS_DIR ? path.resolve(process.env.VS_UI_SHOTS_DIR) : null;
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });

const [PORT, CDP_PORT] = await freePorts(2);
const wt = scratch('deskapp-smoke');
const home = scratchHome('deskapp-home', fs);
let failed = 0;
const check = (n, c, e) => { if (typeof c !== 'boolean') throw new TypeError(`check: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) console.log(`  ✓ ${n}`); else { failed++; console.error(`  ✗ ${n}${e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); check(`ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`, false); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000, step = 200) => { const t = Date.now() + ms; while (Date.now() < t) { let v = null; try { v = await fn(); } catch {} if (v) return v; await sleep(step); } return null; };

try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
execSync(`git worktree add --detach ${wt} HEAD`, { cwd: repo, stdio: 'ignore' });
for (const f of ['src', 'public', 'server.js']) { execSync(`rm -rf ${wt}/${f} && cp -r ${repo}/${f} ${wt}/${f}`); }
fs.symlinkSync(path.join(repo, 'node_modules'), path.join(wt, 'node_modules'));
fs.mkdirSync(path.join(wt, 'data'), { recursive: true });
fs.writeFileSync(path.join(wt, 'data', 'settings.json'), JSON.stringify({ 'desktop.backendPrefs': 'vnc-display, xpra, desktop-singleton' })); // the pin (see the header)
execSync('npm run build:bundles', { cwd: wt, stdio: 'ignore' });

// §E's SHARE legs need an agent the SERVER runs (the .195 merge: since lane channel-withdraw verify r6 the Share dialog
// sends a session by its LIVE webui id and the engine spells the durable key — a client-only roster entry is refused
// `bad_principal`, rightly). ONE stub agent session — a dtach socket + its meta — restored at boot as `w-lane-e`
// (test-channels-aggregate-ui's recipe). Without dtach those legs SKIP by name. The ask leg's "not running any more"
// refusal keeps a CLIENT-ONLY ghost (the server must NOT run it).
const HAVE_DTACH = (() => { try { execFileSync('dtach', ['--help'], { stdio: 'ignore' }); return true; } catch (e) { return e.code !== 'ENOENT'; } })();
const LANE_E = { id: 'w-lane-e', cid: 'a99e0003-0000-4000-8000-0000000000e5', name: 'lane-e agent', sockName: `cw-1-${Date.now()}` };
const LANE_E_KEY = LANE_E.cid;   // lane grants-unify: a conversation is named by its conversation id (the grants store's ONE spelling)
const LANE_E_STUB = path.join(wt, 'stub-cli.cjs');
// r9486 (主开发): THIS RUN's SCRATCH SOCKET — the path the suite hands dtach below, a mark only this run made: dtach's master keeps
// dtach's own argv («dtach -n <this path> …»), so §E's end signals the recorded master only when ITS OWN command line names it
const LANE_E_SOCK = path.join(wt, 'data/sockets', LANE_E.sockName);
if (HAVE_DTACH) {
  fs.writeFileSync(LANE_E_STUB, `'use strict';
// a STUB agent CLI: publishes this process in the CLI session registry of $HOME and stays alive
const fs = require('fs'), path = require('path');
const [cid, name] = process.argv.slice(2);
const dir = path.join(process.env.HOME, '.claude', 'sessions');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, process.pid + '.json'), JSON.stringify({ pid: process.pid, sessionId: cid, name }));
// r9438 (lane bl-windows): ITS OWN identity and its dtach master's (its parent), each with its start (/proc stat field 22), for the
// suite's end — which signals those two identities only, never a pattern over command lines
const statOf = (p) => { try { const t = fs.readFileSync('/proc/' + p + '/stat', 'latin1'); return t.slice(t.lastIndexOf(')') + 2).split(' '); } catch (e) { return null; } };
const me = statOf(process.pid), master = me ? Number(me[1]) : 0, ms = master > 1 ? statOf(master) : null;
const rec = process.argv[1] + '.record.json';
fs.writeFileSync(rec + '.tmp', JSON.stringify({ stub: { pid: process.pid, starttime: me ? me[19] : null }, master: { pid: master, starttime: ms ? ms[19] : null } }));
fs.renameSync(rec + '.tmp', rec);
setInterval(() => {}, 1 << 30);
`);
  const SOCK_DIR = path.join(wt, 'data/sockets'), META_DIR = path.join(wt, 'data/session-meta');
  fs.mkdirSync(SOCK_DIR, { recursive: true }); fs.mkdirSync(META_DIR, { recursive: true });
  fs.writeFileSync(path.join(META_DIR, LANE_E.sockName + '.json'), JSON.stringify({
    webuiSessionId: LANE_E.id, sockName: LANE_E.sockName, claudeSessionId: LANE_E.cid, backendSessionId: LANE_E.cid,
    name: LANE_E.name, mode: 'chat', backend: 'claude', cwd: wt, createdAt: Date.now(), agentToken: 'vsst_' + 'e2edeskappwindowlanee0000000001',
  }));
  execFileSync('dtach', ['-n', LANE_E_SOCK, '-E', '-z', process.execPath, LANE_E_STUB, LANE_E.cid, LANE_E.name], { env: { ...process.env, HOME: home } });
}
// r9438 (主开发, the kill law's oldest case: a pattern is never an identity): §E's stub agent and its dtach master END BY THEIR OWN
// RECORD — the stub wrote its pid and start and its parent's (the dtach master) next to its script at its start; the end signals those
// two identities only, each start read again at the signal, SIGTERM first and SIGKILL only on the same start (endIdsGraced: an exit
// hook cannot await) — never `pkill -f <its path>`, which signals every command line that carries the path
// r9486 (主开发): the master's identity is the stub's PARENT at its start, and nothing proves that parent is this run's dtach — a master
// gone before the stub read it (a crash, a slow start) leaves the stub adopted by whatever reaps orphans, the person's service manager
// among them. So the master is signalled only when ITS OWN command line names this run's scratch socket (LANE_E_SOCK), read at the
// record AND again at the signal; a parent that does not carry it is left alone and said in one line. The stub wrote its own row.
const STUB_RECORD = LANE_E_STUB + '.record.json';
const readStubRecord = () => { try { return JSON.parse(fs.readFileSync(STUB_RECORD, 'utf8')); } catch { return null; } };
const recordIds = (r) => ['stub', 'master'].map((role) => (r && r[role] ? { role, ...r[role] } : null)).filter((x) => x && Number(x.pid) > 1 && x.starttime != null && x.starttime !== '').map((x) => ({ role: x.role, pid: Number(x.pid), starttime: String(x.starttime) }));
const stubIds = () => recordIds(readStubRecord()).map(({ pid, starttime }) => ({ pid, starttime }));
const carriesSock = (pid) => { try { return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0').includes(LANE_E_SOCK); } catch { return false; } };
const endStubFrom = (r, say = (line) => console.log(line)) => {
  const belt = (when) => (id) => { if (id.role !== 'master' || carriesSock(id.pid)) return true; say(`  · §E's end (r9486): the recorded master pid ${id.pid} does not carry this run's socket in its own command line (${when}) — left alone`); return false; };
  const atRecord = recordIds(r).filter((id) => sameStart(id.pid, id.starttime)).filter(belt('read at the record'));
  const atSignal = atRecord.filter((id) => sameStart(id.pid, id.starttime)).filter(belt('read at the signal'));
  return atSignal.length ? endIdsGraced(atSignal.map(({ pid, starttime }) => ({ pid, starttime })), { graceMs: 2000 }) : [];
};
const endStub = () => endStubFrom(readStubRecord());
// §S's fixtures (lane app-launch-singleton): two apps WITNESSED in the scratch HOME — fake binaries in the scratch tree
const FIX_BIN = path.join(wt, 'fixture-bin');
fs.mkdirSync(FIX_BIN, { recursive: true });
const fixApp = (name, body) => { const p = path.join(FIX_BIN, name); fs.writeFileSync(p, `#!/bin/sh\n${body}\n`, { mode: 0o755 }); return p; };
const SINGLE_BIN = fixApp('vs-single-fixture', 'L="$HOME/.vs-single-fixture.lock"\nif [ -f "$L" ] && kill -0 "$(cat "$L")" 2>/dev/null; then echo "handed over to $(cat "$L")"; exit 0; fi\necho $$ > "$L"\nexec sleep 600');
const BLINK_BIN = fixApp('vs-blink-fixture', 'exit 0');
const APPS_DIR = path.join(home, '.local/share/applications');
// written by §S itself (then "Check again"): the earlier legs measure the catalog as the box has it
const writeFixtureEntries = () => { fs.mkdirSync(APPS_DIR, { recursive: true }); for (const [stem, name, exec] of [['vs-single-fixture', 'Single Fixture', SINGLE_BIN], ['vs-blink-fixture', 'Blink Fixture', BLINK_BIN]]) fs.writeFileSync(path.join(APPS_DIR, `${stem}.desktop`), `[Desktop Entry]\nType=Application\nName=${name}\nExec=${exec}\nCategories=Utility;\n`); };
const AGENT_TOKEN = 'vsst_' + 'e2edeskappwindowlanee0000000001'; // LANE_E's session token (restored at boot when dtach is here)
// B-1279 (主开发 r9475 / r9478, record 3246's form): THE HUB AND ITS CHROME THROUGH THE ONE SCRUB — keeper-record-ends driverEnv
// over the vendor-key scrub: the run's roots, its own TMPDIR and runtime folder, the session names, the vendor keys and the
// runner's own names dropped; a Chrome's HOME under the run's folder; the hub's loopback named
const RUN_TMP = path.join(home, 'tmp'), RUN_XDG = path.join(home, 'xr'); for (const d of [RUN_TMP, RUN_XDG]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
const oneScrub = (own = null) => driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && (!k.startsWith('VIBESPACE_') || k === CSP_REPORTS_ENV) && k !== 'WAYLAND_DISPLAY'))), { roots: [wt, home], tmp: RUN_TMP, xdg: RUN_XDG, ...(own ? { home: own } : {}) });
const srvEnv = { ...oneScrub(), ...VNC_ENV, PORT: String(PORT), HOST: '127.0.0.1', HOME: home, VIBESPACE_SKIP_AGENT_HOOKS: '1' };
let srv = null;
const bootServer = () => { srv = spawn(process.execPath, ['server.js'], { cwd: wt, env: srvEnv, stdio: 'ignore' }); return srv; };
bootServer();
const chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--disable-background-timer-throttling', '--window-size=1400,900', `--user-data-dir=${scratch('deskapp-chrome')}`, 'about:blank'], { env: oneScrub(path.join(home, 'chrome-home')), stdio: 'ignore' });
// B-a2fc (主开发 r16009): a recorded app's part goes by its number AND the start the keeper wrote beside it (data/desktop-apps.json: pids, starts)
const recordedIds = () => { try { return Object.values(JSON.parse(fs.readFileSync(path.join(wt, 'data/desktop-apps.json'), 'utf8')).apps).flatMap((a) => Object.entries(a.pids || {}).filter(([, pid]) => idOf(pid)).map(([part, pid]) => ({ pid: Number(pid), starttime: (a.starts || {})[part] ?? null }))); } catch { return []; } };
const { endKnown } = heldEnds((name, answer) => { check(name, false, answer); process.exitCode = 1; });   // the exit code too: these ends run on the exit's road, where the count is already printed
// the singleton's X server THIS run caused — B-1279 (主开发 r8061): by the server's OWN record (src/vnc.js: data/vnc.json — the display,
// the port, the pid and its start) when that pid is still the recorded process AND its own argv is an Xvnc naming our per-run display
// and port; never a listing of /proc
const VNC_DISPLAY = VNC_ENV.VIBESPACE_VNC_DISPLAY, VNC_PORT = VNC_ENV.VIBESPACE_VNC_PORT;
const sameStart = (pid, start) => { const n = idOf(pid); return !!n && String(n.starttime) === String(start); };
const ourXvnc = () => {
  let r = null; try { r = JSON.parse(fs.readFileSync(path.join(wt, 'data', 'vnc.json'), 'utf8')); } catch { return []; }
  const pid = Number(r && r.pid); if (!(pid > 1) || !r.start || !sameStart(pid, r.start)) return [];
  try { const a = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0'); return /^X(tiger)?vnc$/.test(path.basename(a[0])) && a.includes(VNC_DISPLAY) && String(r.port) === VNC_PORT && !!r.sock && a[a.indexOf('-rfbunixpath') + 1] === r.sock ? [pid] : []; } catch { return []; }
};
// the processes a server started on our display (the Xvnc's session: xterm / xfce4-session …), by LINEAGE — the server's own tree, read
// from its own /proc entries while it still runs (a detached child is its child until it ends), each one's DISPLAY read from its own
// environment (a process the run shows as its own); never a listing that opens every process's environment
const treeOf = (pid) => { const out = [], seen = new Set(), q = [Number(pid)]; while (q.length) { const x = q.shift(); if (seen.has(x)) continue; seen.add(x); let ts = []; try { ts = fs.readdirSync(`/proc/${x}/task`); } catch { } for (const t of ts) { let kids = []; try { kids = fs.readFileSync(`/proc/${x}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean).map(Number); } catch { } for (const c of kids) if (!seen.has(c)) { out.push(c); q.push(c); } } } return out; };
const running = (c) => !!c && Number.isInteger(c.pid) && c.exitCode === null && c.signalCode === null;
const onDisplayOf = (c) => (running(c) ? treeOf(c.pid) : []).filter((pid) => { try { return fs.readFileSync(`/proc/${pid}/environ`, 'utf8').split('\0').includes(`DISPLAY=${VNC_DISPLAY}`); } catch { return false; } }).map((pid) => idOf(pid)).filter(Boolean);
const standing = (ids) => ids.filter((id) => sameStart(id.pid, id.starttime));
let ctlSrv = null;
const cleanup = () => {
  const kin = [...onDisplayOf(srv), ...onDisplayOf(ctlSrv)];   // B-1279: the servers' own trees on our display, read BEFORE they end
  endsOf([wt, home]);   // B-1279 (r12768, slice B1): then the roots — what the hub started, by identity
  try { chrome.kill('SIGKILL'); } catch {}
  try { srv?.kill('SIGKILL'); } catch {}
  try { ctlSrv?.kill('SIGKILL'); } catch {}
  for (const id of recordedIds()) endKnown(id, 'a recorded app\'s part'); // a failed leg leaves no X server behind
  if (HAVE_DTACH) { try { endStub(); } catch {} } // r9438: §E's stub agent + its dtach master by THEIR OWN record (each start read again at the signal), never a pattern
  for (const id of [...ourXvnc().map((p) => idOf(p)).filter(Boolean), ...kin]) endId(id, 'SIGTERM'); // …nor the singleton it caused (a SIGKILLed server runs no shutdown; SIGTERM lets Xvnc remove its own lock + socket after we are gone — the reaper is the net)
  dropFiles(desktopFilesOf(path.join(wt, 'data')));   // …nor the two files of its picture
  try { execSync(`git worktree remove --force ${wt}`, { cwd: repo, stdio: 'ignore' }); } catch {}
  try { fs.rmSync(scratch('deskapp-chrome'), { recursive: true, force: true }); } catch {}
  try { fs.rmSync(home, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });

const waitServer = async () => { for (let i = 0; i < 80; i++) { try { await fetch(`http://127.0.0.1:${PORT}/api/home`); return true; } catch { await sleep(250); } } return false; };
check('worktree server boots', verdictOf(await waitServer()));
const WebSocket = require('ws');
const cdpTargets = async () => (await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json());
let target = await until(async () => (await cdpTargets()).find((t) => t.type === 'page'), 20000, 250);
async function page(t) {
  const ws = new WebSocket(t.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map(); const evWait = []; // evWait: who waits on the NEXT CDP event of a method (openPage: DOMContentLoaded)
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } else if (m.method) { for (let i = evWait.length - 1; i >= 0; i--) if (evWait[i].method === m.method) evWait.splice(i, 1)[0].res(m.params || {}); } });
  const next = (method) => new Promise((res) => evWait.push({ method, res }));
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pend.set(id, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id, method, params })); });
  const evalJs = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true }); /* lane dialog-yield: a scripted click here stands for the person's (a form opened by no act of the person stands BEHIND) */ if (r.exceptionDetails) throw new Error('page threw: ' + (r.exceptionDetails.exception?.description || JSON.stringify(r.exceptionDetails))); return r.result.value; };
  await cdp('Page.enable');
  return { ws, cdp, evalJs, next, close: () => { try { ws.close(); } catch {} } };
}
// layout.js holds `_restoring` for 5 s after a load (autosave dropped meanwhile,
// for every window type) — wait it out like a human's first click does, so a
// window opened here is persisted and replayed on the other clients
// A PAGE BOOT IS WAITED ON BY ITS EVENTS, NEVER A BET ON LOAD SPEED (lane int347 — the 196-suite heavy run on 908828bb went
// red once with «no app after 20s» at load 7.8→9.9, green on its retry and alone): the navigate's own answer (a failed
// navigation says why at once), the NEW document's DOMContentLoaded (CDP Page.domContentEventFired, armed BEFORE the
// navigate — client.js builds window.app in its DOMContentLoaded listener, so a missing app after it is a boot CRASH, said as
// one), app.ready, then layout.js's 5 s restore hold. Measured: the first load of the 14 MB bundle took 2.1 s alone and 5–8 s
// with three copies on one core; the old in-page poll (2.369.118) gave it 20 s and the restore wait (12 s) ran out SILENTLY.
// Only HANG_MS (a page that never loads — a hang, not a slow box) fails, naming what never came.
const HANG_MS = 180000;
const within = (pr, what) => { let tm; return Promise.race([pr, new Promise((_, rej) => { tm = setTimeout(() => rej(new Error(`${what} — not after ${HANG_MS / 1000} s: a hang, not a slow load`)), HANG_MS); })]).finally(() => clearTimeout(tm)); };
const waitFor = async (fn, what, step = 200) => { const v = await until(fn, HANG_MS, step); if (!v) throw new Error(`${what} — not after ${HANG_MS / 1000} s: a hang, not a slow load`); return v; };
const openPage = async (p) => {
  await p.cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  const dcl = p.next('Page.domContentEventFired');
  const nav = await p.cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/` });
  if (nav && nav.errorText) throw new Error(`openPage: the navigation failed (${nav.errorText})`);
  await within(dcl, 'openPage: the new document\'s DOMContentLoaded');
  await within(p.evalJs('new Promise((res, rej) => { const go = () => (window.app ? res(app.ready) : rej(new Error("DOMContentLoaded ran and window.app is missing — the App constructor threw (a boot crash, not a slow load)"))); if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => setTimeout(go, 0), { once: true }); else setTimeout(go, 0); })'), 'openPage: app.ready');
  await waitFor(() => p.evalJs('app.layoutManager && app.layoutManager._restoring === false'), 'openPage: layout.js\'s restore hold (_restoring) never ended');
};
// the canvas noVNC paints: is it non-black? (sample the pixels)
const CANVAS_SAMPLE = `(() => { const c = document.querySelector('.window .desktop-app-canvas-probe') || [...document.querySelectorAll('.window canvas')].find((x) => x.width > 50 && x.height > 50); if (!c) return { found: false }; const ctx = c.getContext('2d'); const d = ctx.getImageData(0, 0, c.width, c.height).data; let bright = 0, n = 0; for (let i = 0; i < d.length; i += 64) { n++; if (d[i] + d[i + 1] + d[i + 2] > 60) bright++; } return { found: true, w: c.width, h: c.height, brightFrac: bright / n }; })()`;
// a TRUSTED click (CDP Input) at an element's centre: the layout autosave only
// fires after a real pointerdown/keydown (layout.js's anti-echo guard), and a
// real click is also what the dialog's buttons get from a human
const trustedClick = async (p, selector) => {
  const r = await p.evalJs(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null; el.scrollIntoView?.({ block: 'nearest' }); const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null; })()`);
  if (!r) throw new Error(`trustedClick: ${selector} not clickable`);
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: r.x, y: r.y });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  await p.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: r.x, y: r.y, button: 'left', clickCount: 1 });
  return r;
};
// lane app-launch-singleton: a card whose app RUNS opens that instance — a NEW one (what a leg launching again wants) is the
// card's "Open another" (offered for an app that runs twice, xterm); with nothing running it is the card itself
const launchCardSel = async (p, id) => { const again = `#desktop-launch-dialog .desktop-launch-card-wrap:has(> .desktop-launch-card[data-app-id="${id}"]) .desktop-launch-card-run-again`; return (await p.evalJs(`!!document.querySelector(${JSON.stringify(again)})`)) ? again : `#desktop-launch-dialog .desktop-launch-card[data-app-id="${id}"]`; };
// a FRESH open of the launch dialog: whatever is open goes, the toolbar button
// is clicked, and the dialog has answered (registry rendered + the disclosure
// decided + the 0 ms focus fired) before anyone measures it
const openDialog = async (p) => {
  await p.evalJs(`(() => { document.getElementById('desktop-launch-dialog')?.remove(); document.getElementById('btn-desktop-apps').click(); return true; })()`);
  // ANSWERED = the dialog's own LAST step ran: desktop-app-launcher.js holds its body aria-busy until both reads (/api/user-state
  // + the apps list) are in, the catalog is rendered, the disclosure is decided and its 0 ms focus is given (lane int347). The
  // old 8 s poll returned false SILENTLY when the apps list answered later (three copies on one core: «Checking display
  // backends…» was then read as the ladder verdict), its `.desktop-launch-empty` also matched the desk section's own early
  // line, and a fixed 400 ms stood for the rest. The focus is no signal: a card re-render (a running app's state) drops it.
  return !!(await waitFor(() => p.evalJs(`(() => { const d = document.getElementById('desktop-launch-dialog'); const b = d && d.querySelector('.dialog-body'); return !!b && !b.hasAttribute('aria-busy') && !!d.querySelector('.desktop-launch-registry .desktop-launch-card, .desktop-launch-registry .desktop-launch-empty'); })()`), 'openDialog: the launch dialog never answered (its body still aria-busy, or no catalog)', 100));
};
// the geometry of the open dialog, as the page computes it
const GEOM = `(() => {
  const ov = document.getElementById('desktop-launch-dialog'); if (!ov) return null; const dlg = ov.querySelector('.dialog');
  const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
  // lane dialog-yield: the Apps dialog is a FORM window on the desktop — its title and its ✕ are the window's (the dialog's head is hidden)
  const fw = ov.closest('.window'); const h3 = fw ? fw.querySelector('.window-title') : dlg.querySelector('.dialog-header h3'), x = fw ? fw.querySelector('.win-close') : dlg.querySelector('.dialog-close');
  const hr = R(h3); const hit = document.elementFromPoint(hr.x + hr.w / 2, hr.y + hr.h / 2);
  const card = dlg.querySelector('.desktop-launch-card'); const label = card && card.querySelector('.desktop-launch-card-label');
  const grid = dlg.querySelector('.desktop-launch-grid'); const body = dlg.querySelector('.dialog-body'); const intro = dlg.querySelector('.desktop-launch-intro');
  const vis = (el) => el && getComputedStyle(el).display !== 'none' && el.getBoundingClientRect().width > 0;
  const cols = [...dlg.querySelectorAll('.desktop-launch-col')].filter(vis).map(R);
  const cards = [...dlg.querySelectorAll('.desktop-launch-card')].map((c) => ({ id: c.dataset.appId, disabled: c.disabled, unavailable: c.classList.contains('is-unavailable'), launching: c.classList.contains('is-launching'), svg: !!c.querySelector('.desktop-launch-card-icon svg'), label: c.querySelector('.desktop-launch-card-label')?.textContent, sub: c.querySelector('.desktop-launch-card-sub')?.textContent, visible: vis(c) }));
  return { vw: innerWidth, vh: innerHeight, dlg: R(dlg), scrollLeft: dlg.scrollLeft, scrollWidth: dlg.scrollWidth, clientWidth: dlg.clientWidth, bodyClientW: body.clientWidth, bodyScrollW: body.scrollWidth, bodyContentW: body.clientWidth - parseFloat(getComputedStyle(body).paddingLeft) - parseFloat(getComputedStyle(body).paddingRight),
    h3: hr, h3Hit: !!hit && (hit === h3 || h3.contains(hit)), close: R(x), frame: fw ? R(fw) : null, card: card ? R(card) : null, label: label ? R(label) : null, grid: grid ? R(grid) : null, cols, cards,
    adv: dlg.querySelector('.desktop-launch-adv-toggle')?.getAttribute('aria-expanded') || null, advBodyVisible: vis(dlg.querySelector('.desktop-launch-adv-body')), introVisible: vis(intro), introText: intro ? intro.textContent : '',
    runningVisible: vis(dlg.querySelector('.desktop-launch-running-sec')), focused: document.activeElement ? (document.activeElement.className || document.activeElement.tagName) : null };
})()`;
const shot = async (p, name) => { if (!SHOTS) return; const r = await p.cdp('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(path.join(SHOTS, name), Buffer.from(r.data, 'base64')); };
const INTRO_KEY = (() => { const m = /desktop-launch-intro">\$\{escHtml\(t\('([^']+)'\)\)\}/.exec(fs.readFileSync(path.join(repo, 'src/lib/desktop-app-launcher.js'), 'utf8')); return m ? m[1] : null; })();
const SNAP_SHORT_KEY = (() => { const m = /'snap-profile-unreachable'\) return t\('([^']+)'\)/.exec(fs.readFileSync(path.join(repo, 'src/lib/desktop-app-launcher.js'), 'utf8')); return m ? m[1] : null; })();
const OFFICE_SHORT_KEY = (() => { const m = /code === 'app-absent'\) return t\('([^']+)'\)/.exec(fs.readFileSync(path.join(repo, 'src/lib/desktop-app-launcher.js'), 'utf8')); return m ? m[1] : null; })(); // §7.9: a dimmed LibreOffice card's short reason

let p1 = await page(target);
try {
  await openPage(p1);
  const av = await p1.evalJs(`fetch('/api/desktop/apps').then((r) => r.json())`);
  check('server: vnc-display via Xvfb+x11vnc with the fallback reason', av.availability?.backend === 'vnc-display' && av.availability?.fallbackWhy === XPRA_WHY, av.availability);
  check('the toolbar Apps button is visible (probe found a backend)', verdictOf(await until(() => p1.evalJs(`getComputedStyle(document.getElementById('btn-desktop-apps')).display !== 'none'`), 8000)));
  // 2.369.97 (userW, inc-mu1qa5gj-9qe9): the Apps probe re-applies the chrome
  // settings AFTER the VNC probe has answered, and `toolbar.showDesktopButton`
  // was never declared in the schema — so a machine WITH a VNC server lost its
  // Desktop button on every page load (reproduced with an Xvnc on PATH, A/B
  // against 2.369.95). This box has no Xvnc, so the probe outcome is stated
  // directly: with vnc available, re-applying chrome settings must keep the
  // button; and the setting must be a declared, default-true schema row.
  check('the Desktop button survives a chrome-settings re-apply once VNC is available (the .96 regression shape)', verdictOf(await p1.evalJs(`(() => { app._vncAvailable = true; app._applyChromeSettings(); return getComputedStyle(document.getElementById('btn-desktop')).display !== 'none' && app.settings.get('toolbar.showDesktopButton') === true; })()`)));
  check('…and NOT when the user turned it off (the setting is the switch, not the probe)', verdictOf(await p1.evalJs(`(() => { const prev = app.settings.get('toolbar.showDesktopButton'); app.settings.set('toolbar.showDesktopButton', false); app._applyChromeSettings(); const hidden = getComputedStyle(document.getElementById('btn-desktop')).display === 'none'; app.settings.set('toolbar.showDesktopButton', prev); app._applyChromeSettings(); return hidden && getComputedStyle(document.getElementById('btn-desktop')).display !== 'none'; })()`)));
  check('⚙ menu carries the "Desktop apps…" row (a contribution, when the backend exists)', gateOf(await p1.evalJs(`(async () => { const m = await import('/src/lib/contributions.js').catch(() => null); return true; })()`)) && verdictOf(await p1.evalJs(`app._desktopAppsAvailable === true`)));

  // ── §G THE LAUNCH DIALOG'S GEOMETRY, measured on a fresh open at three viewports ──
  console.log('§G the launch dialog does not clip, scroll or squeeze at 1000×800 / 777×800 / 480×640 (fresh open, computed rects)');
  const VIEWPORTS = [[1000, 800], [777, 800], [480, 640]];
  const patchState = (patch) => p1.evalJs(`fetch('/api/user-state', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: ${JSON.stringify(JSON.stringify(patch))} }).then((r) => r.ok)`);
  const assertGeom = (tag, g, { twoColumns }) => {
    check(`${tag}: the dialog fits the viewport (${g.dlg.w.toFixed(0)}px wide in ${g.vw})`, g.dlg.w <= g.vw && g.dlg.x >= -0.5 && g.dlg.r <= g.vw + 0.5, g.dlg);
    check(`${tag}: .dialog is not scrolled sideways and has nothing to scroll (scrollLeft ${g.scrollLeft}, scrollWidth ${g.scrollWidth} ≤ clientWidth ${g.clientWidth})`, g.scrollLeft === 0 && g.scrollWidth <= g.clientWidth);
    check(`${tag}: the body has no sideways overflow either (${g.bodyScrollW} ≤ ${g.bodyClientW})`, g.bodyScrollW <= g.bodyClientW + 1);
    check(`${tag}: the title is hit-testable at its centre (elementFromPoint lands on the h3)`, verdictOf(g.h3Hit), { h3: g.h3, hit: g.h3Hit });
    { const edge = (g.frame || g.dlg).r; check(`${tag}: ✕ sits inside the ${g.frame ? 'form window' : 'dialog'}'s right 48px (x ${g.close.x.toFixed(0)}..${g.close.r.toFixed(0)} vs right ${edge.toFixed(0)})`, g.close.r <= edge + 0.5 && g.close.x >= edge - 48); }
    check(`${tag}: the intro line renders`, gateOf(g.introVisible) && g.introText.length > 40);
    check(`${tag}: the first app card's label lies inside its card`, !!g.card && !!g.label && g.label.x >= g.card.x - 0.5 && g.label.r <= g.card.r + 0.5 && g.label.w > 0, { card: g.card, label: g.label });
    check(`${tag}: the catalog grid spans the body's content box (${g.grid && g.grid.w.toFixed(0)} of ${g.bodyContentW.toFixed(0)})`, !!g.grid && g.grid.w >= 0.98 * g.bodyContentW);
    if (twoColumns) check(`${tag}: both Advanced columns keep ≥ 38 % of the dialog (${g.cols.map((c) => (100 * c.w / g.dlg.w).toFixed(0) + '%').join('/')})`, g.cols.length === 2 && verdictOf(g.cols.every((c) => c.w >= 0.38 * g.dlg.w)), g.cols);
    else check(`${tag}: ≤768px — the Advanced form is ONE column, each spanning the body`, g.cols.length === 2 && gateOf(g.cols.every((c) => c.w >= 0.98 * g.bodyContentW)) && Math.abs(g.cols[0].x - g.cols[1].x) < 1, g.cols);
  };
  for (const [w, h] of VIEWPORTS) {
    await p1.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w <= 768 });
    await sleep(200);
    check(`${w}×${h}: a fresh open renders the catalog`, verdictOf(await openDialog(p1)));
    let g = await p1.evalJs(GEOM);
    check(`${w}×${h}: the Advanced disclosure is CLOSED on a fresh open (aria-expanded=false, form hidden)`, g.adv === 'false' && !g.advBodyVisible, { adv: g.adv, advBodyVisible: g.advBodyVisible });
    check(`${w}×${h}: nothing is running yet ⇒ the Running section is not shown`, !g.runningVisible);
    check(`${w}×${h}: every registry row is a visible card with an SVG icon — an absent binary is DIMMED with its reason, never hidden`, g.cards.length >= 3 && gateOf(g.cards.every((c) => c.visible && c.svg)) && verdictOf(g.cards.filter((c) => c.unavailable).every((c) => c.disabled && (/not on PATH|parked/i.test(c.sub) || c.sub === SNAP_SHORT_KEY || (!!OFFICE_SHORT_KEY && c.sub === OFFICE_SHORT_KEY)))), g.cards); // B-bfe6 r1: a browser row a snap cannot serve here is dimmed with the SHORT reason (the verdict's sentence is its tooltip)
    // lane D (b): the default-scale control rides a card ONLY on a rung that scales apps (xpra) — this suite's vnc-display
    // rung draws a whole display at the browser's pixels, so there is nothing to choose (the xpra leg: test-desktop-xpra-window §14)
    // §7.9: a LibreOffice row that is not installed carries its "Install…" segment beside the card (never a scale control)
    check(`${w}×${h}: on the vnc-display rung no card carries a default-scale control — a card's wrapper holds the card, plus only a not-installed LibreOffice row's "Install…"`, verdictOf(await p1.evalJs(`(() => { const d = document.getElementById('desktop-launch-dialog'); const cards = [...d.querySelectorAll('.desktop-launch-card')]; return d.querySelectorAll('.desktop-launch-card-scale').length === 0 && cards.length > 0 && cards.every((c) => c.parentElement.classList.contains('desktop-launch-card-wrap') && c.parentElement.firstElementChild === c && [...c.parentElement.children].slice(1).every((x) => x.classList.contains('desktop-launch-card-install') && c.classList.contains('is-unavailable'))); })()`)));
    await shot(p1, `after-fresh-open-${w}x${h}@2x.png`);
    // the closed state has no columns to measure; open the disclosure (a real click) and measure the form
    await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-adv-toggle');
    await sleep(250);
    g = await p1.evalJs(GEOM);
    check(`${w}×${h}: the disclosure opens on click (aria-expanded=true) and the Command input has focus without scrolling the dialog`, g.adv === 'true' && gateOf(g.advBodyVisible) && gateOf(/desktop-launch-exec/.test(g.focused || '')) && g.scrollLeft === 0, { adv: g.adv, focused: g.focused, scrollLeft: g.scrollLeft });
    assertGeom(`${w}×${h} (Advanced open)`, g, { twoColumns: w > 768 });
    await shot(p1, `after-advanced-open-${w}x${h}@2x.png`);
    // …and the disclosure click PERSISTED `true`; put it back so the next fresh open is a control
    check(`${w}×${h}: the disclosure state reached user state (merge-only PATCH)`, verdictOf(await until(() => p1.evalJs(`fetch('/api/user-state').then((r) => r.json()).then((s) => s.desktopAppAdvancedOpen === true)`), 4000, 100)));
    await patchState({ desktopAppAdvancedOpen: false });
  }
  // the LATENT squeeze: three long nowrap Recent entries used to turn 1fr/1fr
  // into 126/692 (measured) — the columns are minmax(0,1fr) now
  await patchState({ desktopAppRecents: [1, 2, 3].map((i) => ({ exec: `/usr/local/lib/some-very-long-vendor-directory-${i}/bin/an-application-with-a-long-name`, args: ['--profile-directory=/home/someone/.config/an-application/profiles/default-profile', '--no-sandbox', '--flag-number-' + i], cwd: '/home/someone/workspace/a-project-with-a-descriptive-name/subdir', label: `Recent ${i}` })), desktopAppAdvancedOpen: true });
  await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 1000, height: 800, deviceScaleFactor: 2, mobile: false });
  await sleep(200);
  check('latent case: a fresh open with three long Recent entries (persisted) and the disclosure persisted open', verdictOf(await openDialog(p1)));
  {
    const g = await p1.evalJs(GEOM);
    check('latent case: the persisted disclosure preference opens the form on a fresh open', g.adv === 'true' && verdictOf(g.advBodyVisible));
    check(`latent case: three Recent rows rendered`, verdictOf(await p1.evalJs(`document.querySelectorAll('#desktop-launch-dialog .desktop-launch-recents .desktop-launch-app').length === 3`)));
    check(`latent case: both columns keep ≥ 38 % beside three nowrap Recent entries (${g.cols.map((c) => (100 * c.w / g.dlg.w).toFixed(0) + '%').join('/')})`, g.cols.length === 2 && verdictOf(g.cols.every((c) => c.w >= 0.38 * g.dlg.w)), g.cols);
    check('latent case: the catalog grid still spans the body', !!g.grid && g.grid.w >= 0.98 * g.bodyContentW);
    check('latent case: no sideways scroll', g.scrollLeft === 0 && g.scrollWidth <= g.clientWidth && g.bodyScrollW <= g.bodyClientW + 1);
    await shot(p1, 'after-latent-three-recents-1000x800@2x.png');
  }
  await patchState({ desktopAppRecents: [], desktopAppAdvancedOpen: false });

  // ── §B THE BROWSERS SECTION'S GEOMETRY (B-bfe6 r1, the 2026-09-23 verifier's probe4): the keep-profile checkbox
  // sat 13×13 ABOVE its text (`.dialog-body label`'s column flex out-ranked `.desktop-launch-check`), and a dimmed
  // snap browser's 204-char English sentence was a 10 px nowrap sub-label cut to ~27 characters (tooltip-only on a
  // phone). A SYNTHETIC snap row rides the catalog fetch in the page so the leg runs on every box, snap or not.
  console.log('§B the Browsers section: the keep-profile box sits LEFT of its text on one row; a dimmed browser card says a short reason, unclipped (1200×800 / 375×667)');
  const SNAP_LONG = 'firefox is a snap: it can only open a profile inside your home folder, outside a hidden one — this instance keeps its data at /tmp/vs-probe/data/desktop-apps, which the snap cannot reach';
  const injectSnapRow = (p) => p.evalJs(`(() => { if (window.__vsSnapFetch) return true; const of = window.fetch; window.__vsSnapFetch = of; window.fetch = function (u, o) { const pr = of.apply(this, arguments); if ((!o || !o.method || o.method === 'GET') && /\\/api\\/desktop\\/apps(\\?|$)/.test(String(u))) return pr.then((r) => r.clone().json().then((j) => { if (j && Array.isArray(j.registry)) j.registry.push({ id: 'vs-snap-probe', label: 'Firefox (probe)', exec: 'firefox', args: [], category: 'browser', browser: 'firefox', available: false, path: null, reason: ${JSON.stringify(SNAP_LONG)}, reasonCode: 'snap-profile-unreachable' }); return new Response(JSON.stringify(j), { status: r.status, headers: { 'Content-Type': 'application/json' } }); })); return pr; }; return true; })()`);
  const BGEOM = `(() => {
    const dlg = document.querySelector('#desktop-launch-dialog .dialog'); if (!dlg) return null;
    const R = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
    const lab = dlg.querySelector('label.desktop-launch-check'); const box = lab && lab.querySelector('input[type=checkbox]'); const txt = lab && lab.querySelector('span');
    const cards = [...dlg.querySelectorAll('.desktop-launch-browsers .desktop-launch-card.is-unavailable')].map((c) => { const s = c.querySelector('.desktop-launch-card-sub'); return { id: c.dataset.appId, sub: s.textContent, title: c.title, sw: s.scrollWidth, cw: s.clientWidth, sh: s.scrollHeight, ch: s.clientHeight }; });
    return { box: box ? R(box) : null, txt: txt ? R(txt) : null, flexDir: lab ? getComputedStyle(lab).flexDirection : null, cards };
  })()`;
  check('control: the short snap reason key is read off the launcher source', !!SNAP_SHORT_KEY && SNAP_SHORT_KEY.length < SNAP_LONG.length / 3, SNAP_SHORT_KEY);
  for (const [w, h] of [[1200, 800], [375, 667]]) {
    await p1.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w <= 768 });
    await sleep(200);
    await injectSnapRow(p1);
    check(`${w}×${h}: a fresh open renders the catalog (with the synthetic snap row)`, gateOf(await openDialog(p1)) && verdictOf(await until(() => p1.evalJs(`!!document.querySelector('#desktop-launch-dialog .desktop-launch-card[data-app-id="vs-snap-probe"]')`), 4000, 100)));
    await p1.evalJs(`document.querySelector('#desktop-launch-dialog label.desktop-launch-check')?.scrollIntoView({ block: 'nearest' }); true`);
    const g = await p1.evalJs(BGEOM);
    check(`${w}×${h}: the keep-profile checkbox is LEFT of its text, on the same row (flex-direction ${g && g.flexDir})`, !!g && !!g.box && !!g.txt && g.box.r <= g.txt.x + 0.5 && g.box.y < g.txt.b && g.box.b > g.txt.y && g.box.w > 0, g && { box: g.box, txt: g.txt });
    const snapCard = g && g.cards.find((c) => c.id === 'vs-snap-probe');
    check(`${w}×${h}: the dimmed snap card says the SHORT reason ("${snapCard && snapCard.sub}") and keeps the full sentence in its tooltip`, !!snapCard && snapCard.sub === SNAP_SHORT_KEY && verdictOf(snapCard.title.includes(SNAP_LONG)), snapCard);
    check(`${w}×${h}: no dimmed browser card's reason is clipped (${g && g.cards.map((c) => `${c.id} ${c.sw}/${c.cw}×${c.sh}/${c.ch}`).join(', ')})`, !!g && g.cards.length >= 1 && verdictOf(g.cards.every((c) => c.sw <= c.cw + 1 && c.sh <= c.ch + 1)), g && g.cards);
    await shot(p1, `browsers-section-${w}x${h}@2x.png`);
  }
  await p1.evalJs(`(() => { if (window.__vsSnapFetch) { window.fetch = window.__vsSnapFetch; delete window.__vsSnapFetch; } document.getElementById('desktop-launch-dialog')?.remove(); return true; })()`);

  // ── §Z the intro line in zh (per-device language; reload-on-switch) ──
  console.log('§Z the intro line speaks the device language');
  check('control: the intro key is read off the launcher source', !!INTRO_KEY && INTRO_KEY.length > 40, INTRO_KEY);
  check('control: the zh dictionary carries the intro key (and ja does, by the i18n-check parity)', typeof zhDict[INTRO_KEY] === 'string' && zhDict[INTRO_KEY].length > 10);
  await p1.evalJs(`localStorage.setItem('vibespace.lang', 'zh'); true`);
  await openPage(p1);
  await openDialog(p1);
  {
    const g = await p1.evalJs(GEOM);
    check('in zh the intro line renders the zh translation (not the English key)', gateOf(g.introVisible) && g.introText === zhDict[INTRO_KEY], { got: g.introText.slice(0, 80) });
    check('in zh the disclosure label is translated too', verdictOf(await p1.evalJs(`document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle').textContent === ${JSON.stringify(zhDict['Advanced: run any command'])}`)));
    check('control: the zh dictionary carries the short snap reason', typeof zhDict[SNAP_SHORT_KEY] === 'string' && zhDict[SNAP_SHORT_KEY].length > 3);
    await shot(p1, 'after-intro-zh-1000x800@2x.png');
  }
  await p1.evalJs(`localStorage.removeItem('vibespace.lang'); true`);
  await p1.cdp('Emulation.clearDeviceMetricsOverride');
  await openPage(p1);

  // ── §C a card click launches, and the card SHOWS it ──
  console.log('§C one click on an app card launches it; the card shows the launching state until the record answers');
  const catalog = (await p1.evalJs(`fetch('/api/desktop/apps').then((r) => r.json())`)).registry || [];
  const cardApp = ['gnome-calculator', 'xterm', 'gedit', 'xmessage'].map((id) => catalog.find((r) => r.id === id && r.available)).find(Boolean) || catalog.find((r) => r.available && r.category !== 'browser');
  if (!cardApp) console.log('  SKIP §C: no available non-browser registry app on this box (the catalog is presence-checked)');
  else {
    await openDialog(p1);
    // hold the ONE launch POST for 1.2 s in the page (the real request still
    // goes out): the keeper answers the moment bring-up starts, so the
    // launching state would otherwise last one round-trip
    await p1.evalJs(`(() => { const of = window.fetch; window.fetch = function (u, o) { const p = of.apply(this, arguments); if (o && o.method === 'POST' && /\\/api\\/desktop\\/apps$/.test(String(u))) { window.fetch = of; return new Promise((res, rej) => p.then((r) => setTimeout(() => res(r), 1200), rej)); } return p; }; return true; })()`);
    await trustedClick(p1, `#desktop-launch-dialog .desktop-launch-card[data-app-id="${cardApp.id}"]`);
    await sleep(300);
    const st = await p1.evalJs(`(() => { const c = document.querySelector('#desktop-launch-dialog .desktop-launch-card[data-app-id="${cardApp.id}"]'); if (!c) return null; const others = [...document.querySelectorAll('#desktop-launch-dialog .desktop-launch-card')].filter((x) => x !== c && !x.classList.contains('is-unavailable')); return { launching: c.classList.contains('is-launching'), disabled: c.disabled, busy: c.getAttribute('aria-busy'), sub: c.querySelector('.desktop-launch-card-sub')?.textContent, spinner: !!c.querySelector('.desktop-launch-card-icon svg') && getComputedStyle(c.querySelector('.desktop-launch-card-icon svg')).animationName !== 'none', othersEnabled: others.every((x) => !x.disabled), cursor: getComputedStyle(c).cursor }; })()`);
    check(`clicking the ${cardApp.label} card shows the launching state: is-launching, disabled, aria-busy, "Launching…", spinning icon`, !!st && gateOf(st.launching) && gateOf(st.disabled) && st.busy === 'true' && gateOf(/Launching/.test(st.sub || '')) && verdictOf(st.spinner), st);
    check('…while the other available cards stay enabled (only the launching one is held)', !!st && verdictOf(st.othersEnabled));
    if (SHOTS) await shot(p1, 'after-card-launching-1400x900.png');
    const cwin = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app'); return w ? { id: w.id, appId: w._desktopAppId } : null; })()`), 15000);
    check('the card launch opens a desktop-app window and closes the dialog', !!cwin && verdictOf(await p1.evalJs(`!document.getElementById('desktop-launch-dialog')`)), cwin);
    if (cwin) {
      const crec = await until(() => p1.evalJs(`fetch('/api/desktop/apps/${cwin.appId}').then((r) => r.json()).then((r) => (r.state === 'ready' ? r : null))`), 25000);
      check(`the card-launched record (${cardApp.exec}) reaches ready`, !!crec && crec.state === 'ready', crec && crec.lastError);
      // the idle-out defaults to NEVER (owner ruling 2026-09-25, desktop.idleTimeoutMin default 0): a launch under the
      // shipped default carries idleTimeoutMs 0, and its bar shows neither a countdown nor a Keep running button
      const idleOff = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${cwin.appId}'); const c = w && w.content.querySelector('.desktop-app-chip-idle'); const b = w && w.content.querySelector('.desktop-app-chip-backend'); if (!c || !b || !b.textContent) return null; const keep = [...w.content.querySelectorAll('button')].find((x) => x.textContent === 'Keep running'); return { chip: c.textContent, chipShown: c.style.display !== 'none', keepShown: !!keep && keep.style.display !== 'none' }; })()`), 8000, 200);
      check('the idle-out is OFF by default: the card-launched record carries idleTimeoutMs 0 (never), no idle countdown chip, no Keep running', !!crec && crec.idleTimeoutMs === 0 && !!idleOff && idleOff.chip === '' && !idleOff.chipShown && !idleOff.keepShown, { idleTimeoutMs: crec && crec.idleTimeoutMs, idleOff });
      // Running shows it, with the slot count, on the next open
      await openDialog(p1);
      const g = await p1.evalJs(GEOM);
      check('with a session live, the Running section shows above the catalog with the slot count', gateOf(g.runningVisible) && verdictOf(await p1.evalJs(`/1 of \\d+ slots|1 running/.test(document.querySelector('#desktop-launch-dialog .desktop-launch-count')?.textContent || '') && document.querySelector('#desktop-launch-dialog .desktop-launch-running-sec').compareDocumentPosition(document.querySelector('#desktop-launch-dialog .desktop-launch-grid')) & Node.DOCUMENT_POSITION_FOLLOWING`)));
      await p1.evalJs(`document.getElementById('desktop-launch-dialog')?.remove(); true`);
      // stop it and close its window so the form-launched session below is the only one
      await p1.evalJs(`fetch('/api/desktop/apps/${cwin.appId}/stop', { method: 'POST' }).then((r) => r.json())`);
      await until(() => p1.evalJs(`fetch('/api/desktop/apps/${cwin.appId}').then((r) => r.json()).then((r) => (r.state === 'exited' || r.state === 'failed' ? r : null))`), 15000);
      await p1.evalJs(`app.wm.closeWindow(${JSON.stringify(cwin.id)}); true`);
      await sleep(300);
    }
  }

  // ── §S lane app-launch-singleton (fleet inc-mv7hxc2n-2cvr): ONE PROGRAM, ONE INSTANCE — an app an agent started is listed
  // and OPENED (never started twice), and a launch that ended as it started is SAID ──
  console.log('§S an agent-started app is listed where a person looks and opened by its card; a launch that ended as it started is said');
  {
    const api = (p, o = {}) => fetch(`http://127.0.0.1:${PORT}${p}`, o).then((r) => r.json());
    const recOf = (id) => api(`/api/desktop/apps/${id}`);
    writeFixtureEntries();
    await api('/api/desktop/apps?witness=recheck'); // the group's "Check again": the two entries are listed now
    const fixtures = await until(async () => { const d = await api('/api/desktop/apps'); const s = (d.registry || []).find((r) => r.label === 'Single Fixture' && r.available); const b = (d.registry || []).find((r) => r.label === 'Blink Fixture' && r.available); return s && b ? { S: s.id, B: b.id, s } : null; }, 20000, 500);
    check('the two fixture apps are listed (witnessed in the scratch HOME), Single runs once', !!fixtures && fixtures.s.runsTwice === false, fixtures);
    if (fixtures) {
      const { S, B } = fixtures;
      const agentStart = () => api('/api/desktop/apps', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AGENT_TOKEN}` }, body: JSON.stringify({ appId: S }) });
      const a1 = await agentStart();
      const r1 = a1 && a1.id ? await until(() => recOf(a1.id).then((r) => (r.state === 'ready' ? r : null)), 25000) : null;
      check(`an AGENT's start of Single Fixture is ready on its own display and says who started it (${r1 && JSON.stringify(r1.launchedBy)})`, !!r1 && gateOf(r1.launchedBy) && r1.launchedBy.kind === 'agent' && (!HAVE_DTACH || r1.launchedBy.name === LANE_E.name), a1);
      const CARD = (id) => `#desktop-launch-dialog .desktop-launch-card[data-app-id="${id}"]`;
      const cardState = (id) => p1.evalJs(`(() => { const c = document.querySelector(${JSON.stringify(CARD(id))}); if (!c) return null; const w = c.closest('.desktop-launch-card-wrap'); const r = (el) => { const b = el.getBoundingClientRect(); return { x: b.x, r: b.right, y: b.y, b: b.bottom }; }; return { running: c.classList.contains('is-running'), said: c.classList.contains('is-said'), disabled: c.disabled, sub: c.querySelector('.desktop-launch-card-sub')?.textContent || '', runs: [...w.querySelectorAll('.desktop-launch-card-run')].map((l) => ({ id: l.dataset.runId, text: l.querySelector('.desktop-launch-card-run-text')?.textContent || '', open: !!l.querySelector('.desktop-launch-card-run-open'), close: !!l.querySelector('.desktop-launch-card-run-stop') })), again: !!w.querySelector('.desktop-launch-card-run-again'), wrap: r(w), card: r(c), dlg: r(document.querySelector('#desktop-launch-dialog .dialog')) }; })()`);
      // the person opens Apps (the agent's viewer is gone — the incident's state)
      await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 2, mobile: false });
      await openDialog(p1);
      await p1.evalJs(`(() => { const c = document.querySelector(${JSON.stringify(CARD(S))}); c?.scrollIntoView({ block: 'center' }); return true; })()`);
      const c1 = r1 ? await cardState(S) : null;
      check(`the Single card says where it runs and who started it ("${c1 && c1.sub}")`, !!c1 && gateOf(c1.running) && verdictOf(new RegExp(`Running on ${r1.display} · started by ${HAVE_DTACH ? `agent session ${LANE_E.name}` : 'an agent'}$`).test(c1.sub)), c1);
      check('…and lists that instance with Open and Close — no "Open another" for an app that runs once; inside the dialog', !!c1 && c1.runs.length === 1 && c1.runs[0].id === a1.id && gateOf(c1.runs[0].open) && gateOf(c1.runs[0].close) && !c1.again && c1.wrap.r <= c1.dlg.r + 0.5, c1);
      await shot(p1, 'singleton-card-running-1400x900.png');
      const nBefore = (await api('/api/desktop/apps')).apps.length;
      await trustedClick(p1, CARD(S));
      const w1 = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(a1.id)}); return w ? w.id : null; })()`), 10000, 100);
      const nAfter = (await api('/api/desktop/apps')).apps.length;
      check(`the card's press OPENS that instance's window (the dialog closed) — no second record (${nBefore} → ${nAfter})`, !!w1 && nAfter === nBefore && verdictOf(await p1.evalJs(`!document.getElementById('desktop-launch-dialog')`)), { w1, nBefore, nAfter });
      if (w1) await p1.evalJs(`app.wm.closeWindow(${JSON.stringify(w1)}); true`); // the viewer leaves — the app keeps running
      // the Desktop button's list: every running app window, an agent's too
      await sleep(300);
      await p1.evalJs(`document.getElementById('btn-desktop').click(); true`);
      const pick = await until(() => p1.evalJs(`(() => { const rows = [...document.querySelectorAll('.desktop-picker .desktop-picker-app')]; const row = rows.find((r) => r.querySelector('[data-host=${JSON.stringify(a1.id)}]')); return row ? { group: [...document.querySelectorAll('.desktop-picker-group')].map((g) => g.textContent), text: row.textContent, stop: !!row.querySelector('.desktop-picker-app-stop'), go: !!row.querySelector('.desktop-picker-app-go') } : null; })()`), 8000, 100);
      check(`the Desktop list names it under "Running apps" with where / who, Open and Close ("${pick && pick.text}")`, !!pick && gateOf(pick.group.includes('Running apps')) && gateOf(pick.text.includes('Single Fixture')) && gateOf(/Running on :\d+ · started by/.test(pick.text)) && gateOf(pick.stop) && verdictOf(pick.go), pick);
      await shot(p1, 'singleton-desktop-list-1400x900.png');
      await p1.evalJs(`document.querySelector('.desktop-picker [data-host=${JSON.stringify(a1.id)}]')?.click(); true`);
      const w1b = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(a1.id)}); return w ? w.id : null; })()`), 8000, 100);
      check('…and its row opens that window', !!w1b);
      if (w1b) await p1.evalJs(`app.wm.closeWindow(${JSON.stringify(w1b)}); true`);
      // the old door (no ifRunning): the singleton hands the second start over — the record SAYS it, the window keeps it
      const a2 = await agentStart();
      const r2 = a2 && a2.id ? await until(() => recOf(a2.id).then((r) => (r.state === 'exited' || r.state === 'failed' ? r : null)), 15000) : null;
      check(`a second start through the old door ends at once with quickExit naming the running one (${r2 && JSON.stringify(r2.quickExit)})`, !!r2 && r2.state === 'exited' && gateOf(r2.quickExit) && r2.quickExit.code === 0 && r2.quickExit.running === a1.id && r2.quickExit.runningDisplay === r1.display, r2 && { state: r2.state, q: r2.quickExit, err: r2.lastError });
      await p1.evalJs(`app.openDesktopApp(${JSON.stringify(a2.id)}); true`);
      const qw = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === ${JSON.stringify(a2.id)}); const q = w && w.content.querySelector('.desktop-app-quick-exit'); return q && q.getBoundingClientRect().width > 0 ? { id: w.id, text: q.querySelector('.desktop-app-quick-exit-text')?.textContent || '', open: q.querySelector('.desktop-app-quick-exit-open')?.textContent || null } : null; })()`), 10000, 100);
      check(`its window STAYS and says it ("${qw && qw.text}") with the door "${qw && qw.open}"`, !!qw && gateOf(/^Single Fixture exited right after it started \(code 0\) — usually the same program is already running on another display$/.test(qw.text)) && qw.open === `Open the one running on ${r1.display}`, qw);
      await shot(p1, 'singleton-window-quick-exit-1400x900.png');
      if (qw) await p1.evalJs(`(() => { const w = app.wm.windows.get(${JSON.stringify(qw.id)}); w.content.querySelector('.desktop-app-quick-exit-open').click(); return true; })()`);
      const swapped = await until(() => p1.evalJs(`(() => { const ws = [...app.wm.windows.values()]; return ws.some((w) => w._desktopAppId === ${JSON.stringify(a1.id)}) && !ws.some((w) => w._desktopAppId === ${JSON.stringify(a2.id)}) ? true : null; })()`), 8000, 100);
      check('…and that door opens the running one in its place', !!swapped);
      await p1.evalJs(`[...app.wm.windows.values()].filter((w) => w.type === 'desktop-app').forEach((w) => app.wm.closeWindow(w.id)); true`);
      // Close on the card stops it (the person's stop)
      await openDialog(p1);
      await trustedClick(p1, `#desktop-launch-dialog .desktop-launch-card-run[data-run-id="${a1.id}"] .desktop-launch-card-run-stop`);
      const stopped = await until(() => recOf(a1.id).then((r) => (r.state === 'exited' ? r : null)), 15000);
      check('Close on the card stops that instance (a person\'s stop)', !!stopped && stopped.stoppedBy === 'user', stopped && { state: stopped.state, by: stopped.stoppedBy });
      const c2 = await until(async () => { const s = await cardState(S); return s && !s.running ? s : null; }, 8000, 150);
      check('…and the card goes back to launching it (no running words, no runs list)', !!c2 && c2.runs.length === 0 && !/Running on/.test(c2.sub), c2);
      await p1.evalJs(`document.getElementById('desktop-launch-dialog')?.remove(); true`);
      // Blink: launched from its card, it ends as it starts and nothing else runs it
      await openDialog(p1);
      await p1.evalJs(`(() => { const c = document.querySelector(${JSON.stringify(CARD(B))}); c?.scrollIntoView({ block: 'center' }); return true; })()`);
      await trustedClick(p1, CARD(B));
      const bw = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app' && w._desktopAppId && w._desktopAppId !== ${JSON.stringify(a1.id)} && w._desktopAppId !== ${JSON.stringify(a2.id)}); const q = w && w.content.querySelector('.desktop-app-quick-exit'); return q ? { id: w.id, appId: w._desktopAppId, text: q.querySelector('.desktop-app-quick-exit-text')?.textContent || '', open: !!q.querySelector('.desktop-app-quick-exit-open') } : null; })()`), 15000, 100);
      check(`Blink's window does not blink shut: it stays and says it ("${bw && bw.text}"), no door (nothing else runs it)`, !!bw && gateOf(/^Blink Fixture exited right after it started \(code 0\)/.test(bw.text)) && !bw.open, bw);
      await shot(p1, 'singleton-window-blink-1400x900.png');
      if (bw) await p1.evalJs(`app.wm.closeWindow(${JSON.stringify(bw.id)}); true`);
      await openDialog(p1);
      await p1.evalJs(`(() => { const c = document.querySelector(${JSON.stringify(CARD(B))}); c?.scrollIntoView({ block: 'center' }); return true; })()`);
      const c3 = await cardState(B);
      check(`the Blink card says it on the next open ("${c3 && c3.sub}")`, !!c3 && gateOf(c3.said) && !c3.disabled && verdictOf(/Blink Fixture exited right after it started \(code 0\) — usually the same program is already running on another display$/.test(c3.sub)), c3);
      await shot(p1, 'singleton-card-quick-exit-1400x900.png');
      await p1.evalJs(`document.getElementById('desktop-launch-dialog')?.remove(); true`);
      // zh on a phone: an agent's Single again + Blink's sentence — both cards in the device language, nothing wider than the screen
      const a3 = await agentStart();
      await until(() => recOf(a3.id).then((r) => (r.state === 'ready' ? r : null)), 25000);
      await p1.evalJs(`localStorage.setItem('vibespace.lang', 'zh'); true`);
      await p1.cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
      await openPage(p1);
      await openDialog(p1);
      await p1.evalJs(`(() => { document.querySelector('#desktop-launch-dialog .desktop-launch-seen-sec')?.scrollIntoView({ block: 'start' }); return true; })()`);
      const z = await cardState(S), zb = await cardState(B);
      const vw = await p1.evalJs('innerWidth');
      check(`zh at 390: the running card reads 「${z && z.sub}」 and its instance row fits the screen`, !!z && gateOf(new RegExp(zhSays('Running on {display} · started by an agent', { display: ':\\d+' }).split(' 启动')[0]).test(z.sub)) && z.runs.length === 1 && z.wrap.r <= vw + 0.5, z);
      check(`zh at 390: the Blink card reads 「${zb && zb.sub}」`, !!zb && verdictOf(/Blink Fixture 刚启动就退出了（code 0）—— 通常是同一程序已在别的显示上运行$/.test(zb.sub)), zb);
      await shot(p1, 'singleton-cards-zh-390x844.png');
      await p1.evalJs(`localStorage.removeItem('vibespace.lang'); document.getElementById('desktop-launch-dialog')?.remove(); true`);
      await p1.cdp('Emulation.clearDeviceMetricsOverride');
      await api(`/api/desktop/apps/${a3.id}/stop`, { method: 'POST' });
      await until(() => recOf(a3.id).then((r) => (r.state === 'exited' ? r : null)), 15000);
      await openPage(p1);
    }
  }

  // ── §P the disclosure: closed by default, persisted open across a reload ──
  console.log('§P "Advanced: run any command" is collapsed by default and its open state survives a reload');
  await openDialog(p1);
  check('a fresh open: the disclosure is closed (nothing persisted)', verdictOf(await p1.evalJs(`document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle').getAttribute('aria-expanded') === 'false'`)));
  check('the disclosure is a BUTTON with aria-expanded + aria-controls, and the cards are buttons (keyboard-reachable)', verdictOf(await p1.evalJs(`(() => { const t = document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle'); const body = document.getElementById(t.getAttribute('aria-controls')); return t.tagName === 'BUTTON' && !!body && [...document.querySelectorAll('#desktop-launch-dialog .desktop-launch-card')].every((c) => c.tagName === 'BUTTON'); })()`)));
  await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-adv-toggle');
  check('click ⇒ open, persisted', verdictOf(await until(() => p1.evalJs(`fetch('/api/user-state').then((r) => r.json()).then((s) => s.desktopAppAdvancedOpen === true && document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle').getAttribute('aria-expanded') === 'true')`), 4000, 100)));
  await openPage(p1);
  await openDialog(p1);
  check('after a reload the disclosure opens by itself (user state), the form visible', verdictOf(await p1.evalJs(`(() => { const t = document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle'); const b = document.querySelector('#desktop-launch-dialog .desktop-launch-adv-body'); return t.getAttribute('aria-expanded') === 'true' && getComputedStyle(b).display !== 'none'; })()`)));

  // the launch dialog: run a command from its form (the disclosure is open from §P)
  check('the launch dialog is open', verdictOf(await p1.evalJs(`!!document.getElementById('desktop-launch-dialog')`)));
  const availText = await p1.evalJs(`document.querySelector('#desktop-launch-dialog .desktop-launch-avail')?.textContent || ''`);
  check('the dialog states the ladder verdict in the chip\'s words', verdictOf(/vnc-display/.test(availText)), availText);
  check('the catalog lists xterm as a card (presence-checked; dimmed+disabled with its reason when absent, enabled when present)', verdictOf(await p1.evalJs(`(() => { const b = document.querySelector('#desktop-launch-dialog .desktop-launch-card[data-app-id="xterm"]'); if (!b) return false; const absent = ${!XTERM_PRESENT ? 'true' : 'false'}; /* 2.369.131: hostFacts.bins never carries xterm — derive presence from PATH, not from a key that is always undefined (the leg passed only while xterm was absent; xpra's install pulled it in) */ return b.disabled === absent && b.classList.contains('is-unavailable') === absent && (!absent || /not on PATH/.test(b.textContent)); })()`)));
  await p1.evalJs(`(() => { const d = document.getElementById('desktop-launch-dialog'); d.querySelector('.desktop-launch-exec').value = ${JSON.stringify(appBin)}; d.querySelector('.desktop-launch-args').value = ${JSON.stringify(appArgs.map((a) => (/\\s/.test(a) ? '"' + a + '"' : a)).join(' '))}; return true; })()`);
  // B-5736 (主开发 r1218 5): RUN JUDGES ITS FOLDER through the field — a typed folder that does not resolve is SAID and nothing is sent;
  // a «~» folder resolves on the machine and the launch carries the ABSOLUTE folder. The launch POST is caught by a page-side stand-in
  // here (answered with an error: nothing started; the real launch below is untouched). (RED: the release before B-5736 sent the box's
  // raw text — the first press POSTed «zz-…», the second «~/…»)
  {
    const runDir = path.join(home, 'b5736-run-dir'); fs.mkdirSync(runDir, { recursive: true });
    await p1.evalJs(`(() => { const tg = document.querySelector('#desktop-launch-dialog .desktop-launch-adv-toggle'); if (tg && tg.getAttribute('aria-expanded') !== 'true') tg.click();
      window.__b5736 = []; const f0 = window.fetch; window.__b5736f0 = f0;
      window.fetch = (u, o) => { if (String(u) === '/api/desktop/apps' && o && o.method === 'POST') { try { window.__b5736.push(JSON.parse(o.body || '{}')); } catch { window.__b5736.push({}); } return Promise.resolve(new Response(JSON.stringify({ error: 'stand-in: not launched (B-5736 leg)' }), { status: 400, headers: { 'Content-Type': 'application/json' } })); } return f0(u, o); };
      document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); return true; })()`);
    const typeCwd = async (text) => { await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-cwd'); await p1.evalJs(`(() => { const i = document.querySelector('#desktop-launch-dialog .desktop-launch-cwd'); i.select(); return true; })()`); await p1.cdp('Input.insertText', { text }); };
    await typeCwd('zz-no-such-folder-b5736');
    await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-run');
    const refused = await until(() => p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent).find((t) => /Not applied/.test(t)) || null`), 10000, 150);
    const posts1 = await p1.evalJs('window.__b5736.length');
    console.log('  B-5736 Run, a folder that does not resolve (the facts judged): ' + JSON.stringify({ refused, posts: posts1 }));
    check('B-5736: Run with a typed folder that does not resolve — the field\'s words are said («Not applied: …») and NOTHING is sent', !!refused && posts1 === 0, { refused, posts1 });
    await p1.evalJs(`document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); true`);
    await typeCwd('~/b5736-run-dir');
    await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-run');
    const sent = await until(() => p1.evalJs('window.__b5736[0] || null'), 10000, 150);
    console.log('  B-5736 Run, a «~» folder (the facts judged): ' + JSON.stringify({ sent: sent && { exec: sent.exec, cwd: sent.cwd } }));
    check(`B-5736: Run with «~/b5736-run-dir» — the launch carries the field's judged ABSOLUTE folder (${runDir}), never the raw text`, !!sent && sent.cwd === runDir, sent && { cwd: sent.cwd });
    await p1.evalJs(`(() => { window.fetch = window.__b5736f0; delete window.__b5736f0; const i = document.querySelector('#desktop-launch-dialog .desktop-launch-cwd'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); return true; })()`);
  }
  // the idle-out defaults to never (2026-09-25) — opt in to 30 min, as a user would in Settings, so the countdown
  // chip below has a record to count down (the timeout is stamped at launch; restored to the default after the chip leg)
  check('PATCH /api/settings opts in to a 30 min idle-out', (await p1.evalJs(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'desktop.idleTimeoutMin': 30 }) }).then((r) => r.status)`)) === 200);
  // a TRUSTED click on Launch (CDP Input): the layout autosave only fires after
  // a real pointerdown/keydown (layout.js's anti-echo guard), exactly as a human's does
  await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-run');
  const win = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app'); return w ? { id: w.id, appId: w._desktopAppId, title: w.title } : null; })()`), 15000);
  check('a desktop-app window appears after Launch', !!win, win);
  const appId = win && win.appId;
  const rec = await until(() => p1.evalJs(`fetch('/api/desktop/apps/${appId}').then((r) => r.json()).then((r) => (r.state === 'ready' ? r : null))`), 20000);
  check('the server record reaches ready', !!rec && rec.state === 'ready', rec && rec.lastError);
  // P8-2 x4: on a keeper-fitted rung the title bar names the APP WINDOW (X's own name, read by the fit's enumeration) — the label only until then
  const xName = await until(async () => { const r = await p1.evalJs(`fetch('/api/desktop/apps/${appId}/windows').then((r) => r.json())`); const top = (r.windows || []).filter((w) => w.depth === 1 && w.w > 1 && w.h > 1 && w.title).sort((a, b) => b.w * b.h - a.w * a.h)[0]; return top ? top.title : null; }, 10000);
  const shown = xName && await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'); return w && w.title === ${JSON.stringify(xName)} && w.titleSpan.textContent === ${JSON.stringify(xName)} ? w.title : null; })()`), 8000);
  check(`the window title is the app window's OWN title ${JSON.stringify(xName)} (X's name; the label ${JSON.stringify(path.basename(appBin))} only until the keeper read it), set as text`, !!shown, { xName, shown });
  const connected = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'); const s = w?.content.querySelector('.desktop-status'); return s && s.textContent === 'Connected' ? s.textContent : null; })()`), 20000);
  check('the status chip says Connected (the ONE bridge relayed the RFB session)', connected === 'Connected', connected);
  const chip = await p1.evalJs(`[...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}')?.content.querySelector('.desktop-app-chip-backend')?.textContent`);
  check('the status bar names the backend rung: "vnc-display" (pinned first — nothing fell, no reason to print)', chip === 'vnc-display', chip);
  const sample = await until(async () => { const s = await p1.evalJs(CANVAS_SAMPLE); return s.found && s.brightFrac > 0.02 ? s : null; }, 20000, 500);
  check('the noVNC canvas is NOT all black (the app is painted)', !!sample, sample);
  check('the idle countdown chip is showing (desktop.idleTimeoutMin opted in to 30 min at launch)', !!rec && rec.idleTimeoutMs === 30 * 60000 && verdictOf(await p1.evalJs(`/idle stop in \\d+ min/.test([...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}')?.content.querySelector('.desktop-app-chip-idle')?.textContent || '')`)), rec && rec.idleTimeoutMs);
  await p1.evalJs(`fetch('/api/settings', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ 'desktop.idleTimeoutMin': null }) }).then((r) => r.status)`);

  // the autosave (500 ms debounce after a trusted input) must carry the openSpec before a second client can replay it
  const saved = await until(() => p1.evalJs(`fetch('/api/layouts').then((r) => r.json()).then((d) => JSON.stringify(d).includes('openDesktopApp') ? true : null)`), 10000, 300);
  check('the layout autosave carries the desktop-app openSpec (a trusted click made the layout user-dirty)', !!saved);
  // a SECOND client sees the same window and the same display
  const t2 = await (async () => { const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' }); return r.json(); })();
  const p2 = await page(t2);
  await openPage(p2);
  const win2 = await until(() => p2.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'); return w ? w.id : null; })()`), 15000);
  const dbg2 = win2 ? null : { p2windows: await p2.evalJs(`[...app.wm.windows.values()].map((w) => [w.type, w._desktopAppId || null, JSON.stringify(w._openSpec || null)])`), autosave: await p1.evalJs(`fetch('/api/layouts').then((r) => r.json()).then((d) => JSON.stringify(d).slice(0, 1500))`), p1windows: await p1.evalJs(`[...app.wm.windows.values()].map((w) => [w.type, JSON.stringify(w._openSpec || null)])`) };
  check('a second browser client gets the same desktop-app window (openSpec replayed by layout sync)', !!win2, dbg2);
  // x5 (docs/design-desktop-apps §7 P8-2 "x5 多客户端 = 单活跃 viewer"): the first client is the ACTIVE viewer — the second
  // opens BLOCKED behind the overlay and takes the window over with Resume here; closing it hands the window back
  const statusOf = (p) => p.evalJs(`[...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}')?.content.querySelector('.desktop-status')?.textContent || null`);
  const overlayOf = (p) => p.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'); const o = w && w.content.querySelector('.desktop-app-blocked'); if (!o || getComputedStyle(o).display === 'none') return null; app.wm.focusWindow(w.id); const r = o.querySelector('.desktop-app-resume').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, msg: o.querySelector('.term-blocked-msg').textContent, title: o.querySelector('.desktop-app-blocked-title').textContent }; })()`);
  const ov2 = await until(() => overlayOf(p2), 20000, 250);
  check(`x5: the second client opens BLOCKED behind "${ov2 && ov2.msg}" naming the app (${ov2 && ov2.title}) — one active viewer per window`, !!ov2 && ov2.msg === 'Active on another client' && !!ov2.title, ov2);
  if (ov2) {
    await p2.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ov2.x, y: ov2.y });
    await p2.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: ov2.x, y: ov2.y, button: 'left', clickCount: 1 });
    await p2.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ov2.x, y: ov2.y, button: 'left', clickCount: 1 });
  }
  const conn2 = await until(async () => ((await statusOf(p2)) === 'Connected' && !(await overlayOf(p2)) ? true : null), 20000);
  check('…Resume here: the second client is Connected (one display — the window is ITS now)', !!conn2, await statusOf(p2));
  const blocked1 = await until(() => overlayOf(p1), 10000, 250);
  check('…and the FIRST client is now blocked behind the overlay', !!blocked1, await statusOf(p1));
  p2.close();
  await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t2.id}`);
  const back1 = await until(async () => ((await statusOf(p1)) === 'Connected' && !(await overlayOf(p1)) ? true : null), 20000, 250);
  check('the second client closing hands the window back: the first is re-elected and Connected again', !!back1, await statusOf(p1));

  // SIGKILL the server, reboot: adopted + the window reconnects
  const pidsBefore = rec.pids;
  srv.kill('SIGKILL');
  await sleep(600);
  check('after SIGKILL the app, its picture server and its X are STILL RUNNING (detached)', verdictOf([pidsBefore.x, pidsBefore.server, pidsBefore.app].every((p) => D.pidAlive(p))));
  bootServer();
  check('the server reboots', verdictOf(await waitServer()));
  const adopted = await until(() => p1.evalJs(`fetch('/api/desktop/apps/${appId}').then((r) => r.json()).then((r) => (r.state === 'ready' && r.adoptedAt ? r : null))`), 20000);
  check('the session is ADOPTED by the new server (same pids, adoptedAt stamped)', !!adopted && adopted.pids.app === pidsBefore.app, adopted && { state: adopted.state, lastError: adopted.lastError });
  const trace = [];
  const reconn = await until(async () => { const st = await p1.evalJs(`[...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}')?.content.querySelector('.desktop-status')?.textContent`); trace.push(`${Date.now() % 100000}:${st}`); return st === 'Connected'; }, 40000, 1000);
  check('the SAME open window reconnects by itself (the view\'s ladder + the broadcast) — zero clicks', !!reconn, reconn ? undefined : trace.join(' | '));

  // a fresh page after the reboot restores the window from the layout
  const t3 = await (async () => { const r = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' }); return r.json(); })();
  const p3 = await page(t3);
  await openPage(p3);
  // x5: p1 (reconnected above) is the active viewer — the fresh page restores the window BLOCKED, and Resume here connects it
  const ov3 = await until(() => overlayOf(p3), 30000, 500);
  check('a page loaded after the reboot restores the window from its openSpec — blocked behind the overlay while the first page is active (x5)', !!ov3, await statusOf(p3));
  if (ov3) {
    await p3.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: ov3.x, y: ov3.y });
    await p3.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: ov3.x, y: ov3.y, button: 'left', clickCount: 1 });
    await p3.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: ov3.x, y: ov3.y, button: 'left', clickCount: 1 });
  }
  const restored = await until(async () => ((await statusOf(p3)) === 'Connected' && !(await overlayOf(p3)) ? true : null), 30000, 500);
  check('…and connects after Resume here (the adopted session serves the new active viewer)', !!restored, await statusOf(p3));
  p3.close();
  await fetch(`http://127.0.0.1:${CDP_PORT}/json/close/${t3.id}`);
  await until(async () => ((await statusOf(p1)) === 'Connected' && !(await overlayOf(p1)) ? true : null), 20000, 250); // handed back to the first page


  // ── §E DESKTOP LANE E (docs/design-desktop-apps-seamless §3.6, the owner's D1–D7): share a window with agents ──
  console.log('§E lane E: Share with agent… from the ⋯ (every rung) and the taskbar menu, the chip, the mode, a revoke; the launcher\'s share row applied at launch and remembered per app');
  {
    const grp = await p1.evalJs(`fetch('/api/tasks', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Lane E group' }) }).then((r) => r.json())`);
    const gid = grp && grp.task && grp.task.id;
    check('a Task Group exists to share with (POST /api/tasks)', !!gid, grp);
    await until(() => p1.evalJs(`(app.sidebar._tasks || []).some((t) => t.id === ${JSON.stringify(gid)})`), 8000, 200);
    // this worktree server runs no agent: ONE live agent session is placed in the client's roster (the picker's source)
    // the SHARE legs' agent is the server's stub (above); a GHOST the server does not run is placed in the client's roster
    // for the ask leg's refusal
    const GHOST = { id: 'w-lane-e-ghost', name: 'lane-e ghost', backend: 'claude', backendSessionId: 'a99e0003-0000-4000-8000-0000000000e6' };
    const injectRoster = (p) => p.evalJs(`(() => { const s = app.sidebar; s._webuiSessions = [...(s._webuiSessions || []).filter((x) => x.id !== 'w-lane-e-ghost'), ${JSON.stringify(GHOST)}]; return true; })()`);
    const stubLive = HAVE_DTACH && !!(await until(() => p1.evalJs(`(app.sidebar._webuiSessions || []).some((x) => x.id === ${JSON.stringify(LANE_E.id)})`), 20000, 200));
    if (HAVE_DTACH) check('FIXTURE: the stub agent the server runs (w-lane-e, restored from its dtach socket) is in the client\'s roster', verdictOf(stubLive));
    else console.log('  SKIP §E share-with-agent legs: they need an agent the server runs (a dtach stub) — no dtach on PATH');
    await injectRoster(p1);
    const winSel = `[...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}')`;
    const reach = () => p1.evalJs(`fetch('/api/desktop/apps/${appId}/reach').then((r) => r.json())`);
    const chipOf = () => p1.evalJs(`(() => { const w = ${winSel}; const c = w && w.content.querySelector('.desktop-app-chip-share'); return c ? { text: c.textContent, shown: getComputedStyle(c).display !== 'none', title: c.title } : null; })()`);
    const r0 = await reach();
    const c0 = await chipOf();
    check('D1: the launched window is shared with NOBODY (GET …/reach: no rows) and shows no share chip', gateOf(Array.isArray(r0.rows)) && r0.rows.length === 0 && gateOf(c0) && !c0.shown, { r0, c0 });
    const more = await p1.evalJs(`(() => { const w = ${winSel}; app.wm.focusWindow(w.id); const b = w.content.querySelector('.desktop-app-more'); if (!b || getComputedStyle(b).display === 'none') return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    check('the ⋯ button shows on the vnc-display rung too (lane E: sharing is offered on EVERY rung)', !!more);
    if (more) {
      const openMore = async () => { for (const t of ['mouseMoved', 'mousePressed', 'mouseReleased']) await p1.cdp('Input.dispatchMouseEvent', { type: t, x: more.x, y: more.y, button: 'left', clickCount: 1 }); await sleep(250); };
      // an app from before the update, on a rung whose picture server cannot be changed under it: its machine says `pictureOnPort`, and the menu
      // says it in one quiet line. The record comes as the hub broadcasts it, with that word added; the next one takes it back
      const told = (word) => p1.evalJs(`fetch('/api/desktop/apps?records=1').then((r) => r.json()).then((l) => { const apps = (l.apps || []).map((a) => (a.id === '${appId}' ? { ...a, sock: ${!word}, ...(${word} ? { pictureOnPort: true } : {}) } : a)); ${relayBroadcastJs(`{ type: 'desktop-apps-updated', apps }`, 'app.ws.globalHandlers')} return apps.length; })`);
      const olderLine = () => p1.evalJs(`(() => { const e = [...document.querySelectorAll('.context-menu > .context-menu-caption')].find((x) => /^Opened before VibeSpace was updated\\./.test(x.textContent.trim())); if (!e) return null; const r = e.getBoundingClientRect(), m = e.closest('.context-menu').getBoundingClientRect(); return { text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1, inside: m.left >= 0 && m.right <= innerWidth && m.bottom <= innerHeight, lines: Math.round(r.height / parseFloat(getComputedStyle(e).lineHeight) || 0) }; })()`);
      await told(true); await openMore(); const line1 = await olderLine(); await shot(p1, 'older-picture-line-1400x900.png');
      check('an app from before the update says so in one quiet line of its ⋯ menu, whole and inside the page', gateOf(line1) && line1.text === 'Opened before VibeSpace was updated. Close it and open it again to finish the update for this app.' && line1.whole && line1.inside, line1);
      await p1.evalJs(`document.querySelector('.context-menu')?.remove(); true`); await told(false); await openMore();
      check('…and an app opened since says nothing', (await olderLine()) === null);
      await p1.evalJs(`document.querySelector('.context-menu')?.remove(); true`);
      // the file its picture comes through was deleted (`pictureGone`): a window that shows the app is told while the work in it can be saved; an
      // empty pane says what happened and what to do; the file made again, the picture comes back
      const GONE = 'The file this app’s picture comes through was deleted from the temporary folder.';
      const toldGone = (on) => p1.evalJs(`fetch('/api/desktop/apps?records=1').then((r) => r.json()).then((l) => { const apps = (l.apps || []).map((a) => (a.id === '${appId}' && ${on} ? { ...a, pictureGone: true } : a)); ${relayBroadcastJs(`{ type: 'desktop-apps-updated', apps }`, 'app.ws.globalHandlers')} return apps.length; })`);
      const goneNow = () => p1.evalJs(`(() => { const w = ${winSel}, e = w.content.querySelector('.desktop-app-picture-gone'), p = e && e.firstElementChild, r = p && p.getBoundingClientRect(), c = w.content.getBoundingClientRect(); return { panel: p ? p.textContent : null, inside: !!r && r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1, toast: [...document.querySelectorAll('#global-toasts > *')].some((x) => x.textContent.includes(${JSON.stringify(GONE)})), state: w._desktopAppView.state }; })()`);
      await toldGone(true); const g1 = await until(async () => { const g = await goneNow(); return g.toast ? g : null; }, 4000);
      check('a picture whose file was deleted: the window that still shows the app says so once, and hides nothing', !!g1 && g1.panel === null && g1.state === 'connected', g1 || await goneNow());
      await p1.evalJs(`${winSel}._desktopAppView.disconnect(); true`); const g2 = await until(async () => { const g = await goneNow(); return g.panel ? g : null; }, 4000); await shot(p1, 'picture-gone-1400x900.png');
      check('…a window that cannot show it says what happened and what to do, whole and inside', !!g2 && g2.panel.startsWith(GONE) && g2.panel.endsWith('then close the app and open it again.') && g2.inside, g2 || await goneNow());
      await toldGone(false); const g3 = await until(async () => { const g = await goneNow(); return !g.panel && g.state === 'connected' ? g : null; }, 15000);
      check('…and the picture comes back once the file is there again', !!g3, g3 || await goneNow());
      // the shared Desktop that an earlier version started: the same quiet line in its own ⋯, with what ends it (the hub's answer is a stand-in's)
      await p1.evalJs(`(() => { const f = window.fetch; window.__fetchWas = f; window.fetch = (u, o) => (/\\/api\\/vnc\\/start$/.test(String(u && u.url || u)) ? Promise.resolve(new Response(JSON.stringify({ available: true, running: true, port: 1, older: true }), { headers: { 'content-type': 'application/json' } })) : f(u, o)); app.openDesktop(); return true; })()`);
      const deskMore = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((x) => x._isDesktop), b = w && w.content.querySelector('.desktop-app-more'); if (!b) return null; b.dataset.deskMore = '1'; return true; })()`), 8000);
      // the stand-in's picture never connects: as its first try fails, Reconnect joins the bar and the ⋯ steps aside for it, so a press aimed a moment
      // before that lands on Reconnect. It is pressed again until the line shows; a ⋯ that opens nothing stays red
      const readLine = () => p1.evalJs(`(() => { const e = document.querySelector('.context-menu > .context-menu-caption'); if (!e) return null; const m = e.closest('.context-menu').getBoundingClientRect(); return { text: e.textContent.trim(), whole: e.scrollWidth <= e.clientWidth + 1, inside: m.left >= 0 && m.right <= innerWidth && m.bottom <= innerHeight }; })()`);
      const deskLine = deskMore ? await until(async () => { await trustedClick(p1, '[data-desk-more]'); await sleep(250); return readLine(); }, 12000) : null; await shot(p1, 'older-desktop-line-1400x900.png');
      check('a Desktop from before the update says so in its own ⋯, with what ends it', !!deskMore && !!deskLine && deskLine.text === 'Started before VibeSpace was updated. The update reaches this Desktop when the computer it runs on is restarted, or when its VNC server is ended; what is open in it closes then.' && deskLine.whole && deskLine.inside, { deskMore, deskLine });
      await p1.evalJs(`(() => { document.querySelector('.context-menu')?.remove(); window.fetch = window.__fetchWas; const e = [...app.wm.windows].find(([, x]) => x._isDesktop); if (e) app.wm.closeWindow(e[0]); app.wm.focusWindow(${winSel}.id); return true; })()`);
      await openMore();
      const rows = await p1.evalJs(`[...document.querySelectorAll('.context-menu > .context-menu-item, .context-menu > .context-menu-caption')].map((e) => e.childNodes[0] ? e.childNodes[0].textContent.trim() : e.textContent.trim())`);   // lane ui-controls-and-bugs: the About line is a caption row
      check(`the ⋯ menu carries "Share with agent…" and "Ask an agent to take control…" — and no Scale ▸ / Show window frame ▸ on a whole-display rung (${JSON.stringify(rows)})`, gateOf(rows.includes('Share with agent…')) && gateOf(rows.includes('Ask an agent to take control…')) && !rows.some((r) => /^Scale|^Show window frame/.test(r)), rows);
      // design 009 §B2: the ⋯ opens with the "About this window" fact line + a separator — address the row by its place
      // among ALL the menu's children (nth-child counts the separator too)
      check('design 009 §B2: the ⋯ opens with ONE plain "About this window" line (memory + how it is shown, no PSS / CPU)', gateOf(/^About this window: \d+(\.\d)? [MG]B memory · shown with vnc-display/.test(rows[0] || '')) && !/PSS|CPU/.test(rows[0] || ''), rows[0]);
      const shareNth = await p1.evalJs(`[...document.querySelector('.context-menu').children].findIndex((e) => e.classList.contains('context-menu-item') && (e.childNodes[0] ? e.childNodes[0].textContent.trim() : e.textContent.trim()) === 'Share with agent…') + 1`);
      await trustedClick(p1, '.context-menu > :nth-child(' + shareNth + ')');
    }
    const dlg = await until(() => p1.evalJs(`(() => { const d = document.getElementById('window-share-dialog'); if (!d || !d.querySelector('.wshare-picker')) return null; return { sessions: [...d.querySelectorAll('.wshare-pick .pp-row')].map((i) => i.dataset.key).filter((k) => k.startsWith('session:')).map((k) => k.slice(8)), groups: [...d.querySelectorAll('.wshare-pick .pp-row')].map((i) => i.dataset.key).filter((k) => k.startsWith('group:')).map((k) => k.slice(6)), mode: d.querySelector('.wshare-mode-btn.active')?.dataset.mode, intro: d.querySelector('.wshare-intro')?.textContent || '' }; })()`), 8000, 150);
    check('"Share with agent…" opens the dialog: the live agent (by its conversation key) and the Task Group in the ONE principal picker, the mode Auto', !!dlg && (!stubLive || gateOf(dlg.sessions.includes(LANE_E_KEY))) && gateOf(dlg.groups.includes(gid)) && dlg.mode === 'auto' && verdictOf(/Hidden from every agent until you share it/.test(dlg.intro)), dlg || { toasts: await p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent)`), menu: await p1.evalJs(`[...document.querySelectorAll('.context-menu')].length`), reach: await reach() });
    await shot(p1, 'lane-e-share-dialog.png');
    if (stubLive) {
    await trustedClick(p1, `#window-share-dialog .pp-row[data-key="session:${LANE_E_KEY}"]`);
    const c1 = await until(async () => { const c = await chipOf(); return c && c.shown && /^Shared with 1 · Auto$/.test(c.text) ? c : null; }, 8000, 150);
    const r1 = await reach();
    check(`picking the agent SHARES the window (POST …/reach) and the chip appears at once: "${c1 && c1.text}" (its tooltip names the agent)`, !!c1 && gateOf(/lane-e agent/.test(c1.title)) && r1.rows.length === 1 && r1.rows[0].principal.id === LANE_E_KEY && r1.rows[0].by === 'user', { c1, rows: r1.rows });
    await trustedClick(p1, '#window-share-dialog .wshare-mode-btn[data-mode="pixels"]');
    const c2 = await until(async () => { const c = await chipOf(); return c && /· Pixels$/.test(c.text) ? c : null; }, 8000, 150);
    check('D7: the Pixels segment switches the share\'s mode (PUT …/reach/mode) and the chip names it', !!c2 && (await reach()).mode === 'pixels', c2);
    await shot(p1, 'lane-e-shared-pixels.png');
    await p1.evalJs(`document.querySelector('#window-share-dialog .btn-create')?.click(); true`);
    // the title-bar / taskbar menu carries the same rows
    const it = await p1.evalJs(`(() => { const w = ${winSel}; const el = document.querySelector('.taskbar-item[data-win-id="' + w.id + '"]'); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    if (!it) check('the app has a taskbar item', false);
    else {
      await p1.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: it.x, y: it.y });
      await p1.cdp('Input.dispatchMouseEvent', { type: 'mousePressed', x: it.x, y: it.y, button: 'right', buttons: 2, clickCount: 1 });
      await p1.cdp('Input.dispatchMouseEvent', { type: 'mouseReleased', x: it.x, y: it.y, button: 'right', buttons: 0, clickCount: 1 });
      await sleep(300);
      const trows = await p1.evalJs(`[...document.querySelectorAll('.taskbar-context-menu > .taskbar-context-menu-item')].map((e) => e.childNodes[0] ? e.childNodes[0].textContent.trim() : e.textContent.trim())`);
      check(`the taskbar menu carries "Share with agent…" and "Ask an agent to take control…" (${JSON.stringify(trows)})`, gateOf(trows.includes('Share with agent…')) && verdictOf(trows.includes('Ask an agent to take control…')), trows);
      const idx = trows.indexOf('Share with agent…');
      // pressed by a MARK on the row found by its words — never an nth-child index (lane ui-controls-and-bugs pick 2: a menu's
      // information rows are CAPTIONS, children that are not items, which an item index miscounts)
      if (idx >= 0) { await p1.evalJs(`(() => { document.querySelectorAll('[data-pick-row]').forEach((x) => x.removeAttribute('data-pick-row')); const r = [...document.querySelectorAll('.taskbar-context-menu > .taskbar-context-menu-item')].find((e) => (e.childNodes[0] ? e.childNodes[0].textContent.trim() : e.textContent.trim()) === 'Share with agent…'); if (r) r.setAttribute('data-pick-row', '1'); return !!r; })()`); await trustedClick(p1, '.taskbar-context-menu > [data-pick-row="1"]'); }
      const checked = await until(() => p1.evalJs(`(() => { const i = document.querySelector('#window-share-dialog .pp-row[data-key="session:${LANE_E_KEY}"]'); return i ? { checked: i.getAttribute('aria-selected') === 'true', mode: document.querySelector('#window-share-dialog .wshare-mode-btn.active')?.dataset.mode } : null; })()`), 8000, 150);
      check('…it opens the same dialog, the agent PICKED and Pixels active (the current share)', !!checked && gateOf(checked.checked) && checked.mode === 'pixels', checked);
      await trustedClick(p1, `#window-share-dialog .pp-row[data-key="session:${LANE_E_KEY}"]`);
      const gone = await until(async () => { const c = await chipOf(); return c && !c.shown ? true : null; }, 8000, 150);
      check('un-picking REVOKES (DELETE …/reach): the chip goes and the window is hidden again', !!gone && (await reach()).rows.length === 0);
      await p1.evalJs(`document.getElementById('window-share-dialog')?.remove(); true`);
    }
    } else await p1.evalJs(`document.getElementById('window-share-dialog')?.remove(); true`);   // (no stub agent: the share legs SKIPped by name above)
    // the ASK dialog: one agent, an optional line, "wake it now" OFF by default — the GHOST agent has no live session on
    // the server, so the send is refused BY NAME (a toast), never silently
    await injectRoster(p1);   // (a sessions broadcast since the first injection replaces the client's roster)
    await p1.evalJs(`${winSel}._desktopAppAsk(); true`);
    const ask = await until(() => p1.evalJs(`(() => { const d = document.getElementById('window-ask-dialog'); if (!d || !d.querySelector('.wshare-intro')) return null; const wake = [...d.querySelectorAll('input[type=checkbox]')][0]; return { agents: [...d.querySelectorAll('.wshare-agent .pp-row .pp-name')].map((o) => o.textContent), wakeOff: wake && wake.checked === false, explain: d.querySelector('.wshare-note')?.textContent || '' }; })()`), 8000, 150);
    check('"Ask an agent to take control…": the live agent in the picker, "Wake it now" OFF by default, the plain words ("its next turn — nothing is billed")', !!ask && gateOf(ask.agents.includes('lane-e ghost')) && (!stubLive || gateOf(ask.agents.includes('lane-e agent'))) && gateOf(ask.wakeOff) && verdictOf(/next turn — nothing is billed/.test(ask.explain)), ask);
    await shot(p1, 'lane-e-ask-dialog.png');
    if (ask) {
      await trustedClick(p1, '#window-ask-dialog .pp-row[data-key="w-lane-e-ghost"]');   // the agent the server does not run
      await trustedClick(p1, '#window-ask-dialog .btn-create');
      const toast = await until(() => p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent).find((t) => /not running any more|Could not send/.test(t)) || null`), 6000, 150);
      check(`…a send for an agent the server does not run is refused by name — a toast, never silent ("${toast}")`, !!toast);
      await p1.evalJs(`document.getElementById('window-ask-dialog')?.remove(); true`);
    }
    // THE LAUNCHER'S ROW (D2 before launch): set it, launch, the new window carries it; the app remembers it
    const launchApp = catalog.find((r) => r.id === 'xterm' && r.available) || catalog.find((r) => r.available && r.category !== 'browser');
    if (!launchApp) console.log('  SKIP §E launcher legs: no available non-browser registry app');
    else {
      await p1.evalJs(`fetch('/api/user-state', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ desktopAppAdvancedOpen: false }) }).then((r) => r.ok)`);
      await openDialog(p1);
      await injectRoster(p1);
      const row = await p1.evalJs(`(() => { const r = document.querySelector('#desktop-launch-dialog .desktop-launch-share'); const b = r && r.querySelector('.desktop-launch-share-btn'); return r ? { shown: getComputedStyle(r).display !== 'none', text: b.textContent } : null; })()`);
      check(`the launch dialog has the "Share with agents" row under the machine picker, hidden-by-default in its words ("${row && row.text}")`, !!row && gateOf(row.shown) && verdictOf(/Hidden from agents/.test(row.text)), row);
      await trustedClick(p1, '#desktop-launch-dialog .desktop-launch-share-btn');
      await until(() => p1.evalJs(`!!document.querySelector('.wshare-popover .pp-row[data-key^="group:"]')`), 4000, 100);
      // design 009 §B3: the row sits in the dialog's FOOTER now — its picker opens near the page's bottom and must stay on
      // the page as it fills (createPopover re-clamps on resize; measured before: the group row at y 928 on an 813 px page)
      // a person sees the picker only after its first frame (createPopover places it then, visibility hidden until) — wait for
      // that, as the eye does, instead of clicking an unplaced picker
      const frames = () => p1.evalJs('new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true))))');
      const popIn = await until(() => p1.evalJs(`(() => { const p = document.querySelector('.wshare-popover'); if (!p || p.style.visibility === 'hidden') return null; const r = p.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight }; })()`), 3000, 50);
      check('the share picker opened from the footer row lies wholly on the page (re-clamped as it fills)', !!popIn && popIn.top >= 0 && popIn.bottom <= popIn.vh + 1, popIn);
      await trustedClick(p1, `.wshare-popover .pp-row[data-key=${JSON.stringify('group:' + gid)}]`);
      await frames(); // the toggle re-renders the picker; a size change re-clamps it on the next frame
      await trustedClick(p1, '.wshare-popover .wshare-mode-btn[data-mode="pixels"]');
      const sum = await p1.evalJs(`document.querySelector('#desktop-launch-dialog .desktop-launch-share-btn').textContent`);
      check(`the popover picks the Task Group and Pixels; the row says so ("${sum}")`, gateOf(/Lane E group/.test(sum)) && verdictOf(/Pixels/.test(sum)), sum);
      await shot(p1, 'lane-e-launcher-popover.png');
      await p1.evalJs(`document.querySelector('.wshare-popover')?.remove(); true`);
      await trustedClick(p1, await launchCardSel(p1, launchApp.id)); // a NEW instance (lane app-launch-singleton: "Open another" while one runs)
      const nw = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app' && w._desktopAppId !== '${appId}'); return w ? w._desktopAppId : null; })()`), 15000, 200);
      const nr = nw ? await p1.evalJs(`fetch('/api/desktop/apps/${nw}/reach').then((r) => r.json())`) : null;
      check(`the launched ${launchApp.label} carries the share from the dialog (the Task Group, mode pixels)`, !!nr && nr.mode === 'pixels' && nr.rows.length === 1 && nr.rows[0].principal.kind === 'group' && nr.rows[0].principal.id === gid, nr || { launched: nw, toasts: await p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent)`), dialog: await p1.evalJs(`!!document.getElementById('desktop-launch-dialog')`), popover: await p1.evalJs(`document.querySelectorAll('.wshare-popover, .pp-pop').length`), active: await p1.evalJs(`document.activeElement ? document.activeElement.className : null`) });
      const mem = await until(() => p1.evalJs(`fetch('/api/user-state').then((r) => r.json()).then((s) => s.desktopAppReach && s.desktopAppReach[${JSON.stringify(launchApp.id)}] ? s.desktopAppReach[${JSON.stringify(launchApp.id)}] : null)`), 5000, 150);
      check(`the choice is remembered PER APP (user state desktopAppReach[${launchApp.id}])`, !!mem && mem.mode === 'pixels' && verdictOf(mem.principals.some((p) => p.id === gid)), mem);
      // a fresh page (the memory loaded from user state), the row untouched: the next launch of that app proposes it
      await openPage(p1);
      await openDialog(p1);
      // LANE E VERIFY (the verifier's major): BEFORE the click, the dialog SAYS what it will share — the row never reads
      // "Hidden" while an app remembers a share, and the app's card names the remembered share (group + Pixels)
      const said = await until(() => p1.evalJs(`(() => { const c = document.querySelector('#desktop-launch-dialog .desktop-launch-card[data-app-id="${launchApp.id}"] .desktop-launch-card-share'); const b = document.querySelector('#desktop-launch-dialog .desktop-launch-share-btn'); return c ? { chip: c.textContent, row: b ? b.textContent : null } : null; })()`), 8000, 150);
      check(`before the second launch the ${launchApp.label} card names the remembered share ("${said && said.chip}") and the untouched row does not say hidden ("${said && said.row}")`, !!said && gateOf(/Lane E group/.test(said.chip)) && gateOf(/Pixels/.test(said.chip)) && !/Hidden/.test(said.row) && verdictOf(/as you last shared it/.test(said.row)), said);
      const otherChip = await p1.evalJs(`(() => { const cs = [...document.querySelectorAll('#desktop-launch-dialog .desktop-launch-card[data-app-id]')].filter((c) => c.dataset.appId !== ${JSON.stringify(launchApp.id)}); return { cards: cs.length, chips: cs.filter((c) => c.querySelector('.desktop-launch-card-share')).length }; })()`);
      check(`…and only that app's card carries a chip (${otherChip.chips} of ${otherChip.cards} other cards) — the memory is per app`, otherChip.chips === 0, otherChip);
      await shot(p1, 'lane-e-launcher-remembered.png');
      await p1.evalJs(`document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); true`);
      await trustedClick(p1, await launchCardSel(p1, launchApp.id)); // a NEW instance (lane app-launch-singleton: "Open another" while one runs)
      const applied = await until(() => p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent).find((t) => /Started shared with/.test(t)) || null`), 10000, 150);
      check(`…and the launch that applied it says so in a toast ("${applied}")`, !!applied && gateOf(/Lane E group/.test(applied)) && gateOf(/Pixels/.test(applied)) && verdictOf(/window's ⋯/.test(applied)), applied);
      const nw2 = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app' && w._desktopAppId !== '${appId}' && w._desktopAppId !== ${JSON.stringify(nw)}); return w ? w._desktopAppId : null; })()`), 15000, 200);
      const nr2 = nw2 ? await p1.evalJs(`fetch('/api/desktop/apps/${nw2}/reach').then((r) => r.json())`) : null;
      check('after a reload, an untouched row launches the same app with what it REMEMBERS (the Task Group, pixels)', !!nr2 && nr2.mode === 'pixels' && verdictOf(nr2.rows.some((r) => r.principal.id === gid)), nr2);
      // LANE E VERIFY R2 (M2): the Task Group the app remembers is DELETED between two launches (a re-created group gets a
      // new id — this one never comes back). The card chip and the launch toast name it ABSENT in the picker's words,
      // never by its remembered name as if it were there.
      const delGrp = await p1.evalJs(`fetch('/api/tasks/${gid}', { method: 'DELETE' }).then((r) => r.status)`);
      const goneFromRoster = await until(() => p1.evalJs(`!(app.sidebar._tasks || []).some((t) => t.id === ${JSON.stringify(gid)})`), 8000, 200);
      check(`the Task Group is deleted (DELETE /api/tasks → ${delGrp}) and leaves the client's roster`, delGrp === 200 && !!goneFromRoster);
      await openDialog(p1);
      const stale = await until(() => p1.evalJs(`(() => { const c = document.querySelector('#desktop-launch-dialog .desktop-launch-card[data-app-id="${launchApp.id}"] .desktop-launch-card-share'); return c ? c.textContent : null; })()`), 8000, 150);
      check(`the card of an app whose remembered group is gone says so ("${stale}")`, !!stale && gateOf(/Lane E group \(not in the list now\)/.test(stale)) && verdictOf(/Pixels/.test(stale)), stale);
      await shot(p1, 'lane-e-launcher-group-gone.png');
      await p1.evalJs(`document.querySelectorAll('#global-toasts > *').forEach((e) => e.remove()); true`);
      await trustedClick(p1, await launchCardSel(p1, launchApp.id)); // a NEW instance (lane app-launch-singleton: "Open another" while one runs)
      const staleToast = await until(() => p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent).find((t) => /Started shared with/.test(t)) || null`), 10000, 150);
      check(`…and the launch toast says it too ("${staleToast}")`, !!staleToast && verdictOf(/Lane E group \(not in the list now\)/.test(staleToast)), staleToast);
      const nw3 = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w.type === 'desktop-app' && ![${JSON.stringify(appId)}, ${JSON.stringify(nw)}, ${JSON.stringify(nw2)}].includes(w._desktopAppId)); return w ? w._desktopAppId : null; })()`), 15000, 200);
      for (const id of [nw, nw2, nw3].filter(Boolean)) { await p1.evalJs(`fetch('/api/desktop/apps/${id}/stop', { method: 'POST' }).then((r) => r.json())`); }
      await until(() => p1.evalJs(`(() => ![...app.wm.windows.values()].some((w) => w.type === 'desktop-app' && w._desktopAppId !== '${appId}'))()`), 15000, 200);
    }
  }

  // Stop from the window's own button
  await p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'); w.content.querySelector('.desktop-app-stop').click(); return true; })()`);
  // round 3 A2 (docs/design-desktop-apps-seamless §3.2): a Stop closes the window itself — with a toast, never a dead "Stopped" shell
  const tStop = Date.now();
  const ended = await until(() => p1.evalJs(`(() => ![...app.wm.windows.values()].find((w) => w._desktopAppId === '${appId}'))()`), 15000, 50);
  const stopMs = Date.now() - tStop;
  const stopToasts = await p1.evalJs(`[...document.querySelectorAll('#global-toasts > *')].map((e) => e.textContent)`);
  check(`Stop ⇒ the window closes itself (${stopMs} ms) with the "<app> stopped" toast`, !!ended && verdictOf(stopToasts.some((x) => / stopped/.test(x))), { ended, stopToasts });
  await sleep(500);
  check('Stop leaves no X / picture server / app behind (every recorded pid gone)', verdictOf([pidsBefore.x, pidsBefore.server, pidsBefore.app].every((p) => !D.pidAlive(p))));
  const rec2 = await p1.evalJs(`fetch('/api/desktop/apps/${appId}').then((r) => r.json())`);
  check('…the record says who ended it (exited, stoppedBy user) — the verdict every client closes on', rec2.state === 'exited' && rec2.stoppedBy === 'user', { state: rec2.state, stoppedBy: rec2.stoppedBy });

  // the singleton Desktop window still goes through the shared component + bridge — on THIS run's names
  const XVNC = D.binOnPath('Xtigervnc', { env: process.env }) || D.binOnPath('Xvnc', { env: process.env });
  const expected = XVNC ? 'Connected' : 'no VNC server installed';
  await p1.evalJs(`app.openDesktop(); true`);
  const singleton = await until(() => p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._isDesktop); const s = w?.content.querySelector('.desktop-status')?.textContent || ''; return /Connect|Desktop unavailable|no VNC server|Starting/.test(s) && s !== 'Connecting…' && s !== 'Starting desktop…' ? s : null; })()`), 15000);
  check(`the singleton Desktop window renders through the shared component — its status chip says what this box produces: ${XVNC ? `"Connected" (${path.basename(XVNC)} on PATH)` : 'the server\'s own "no VNC server installed" text (no Xvnc on PATH)'}; saw ${JSON.stringify(singleton)}`, !!singleton && (XVNC ? singleton === 'Connected' : verdictOf(/no VNC server installed/.test(singleton))), { expected, singleton });
  check('the singleton window carries the counter-zoom rule on its container', verdictOf(await p1.evalJs(`(() => { const w = [...app.wm.windows.values()].find((w) => w._isDesktop); return w.content.firstChild.style.zoom === 'calc(1 / var(--ui-scale, 1))'; })()`)));
  const vst = await p1.evalJs(`fetch('/api/vnc/status').then((r) => r.json())`);
  check(`the singleton runs on THIS run's display (${VNC_DISPLAY}), never the machine-global :7, and at a file: no port is said, and the one it is configured with stays shut`, (XVNC ? vst.port === null : String(vst.port) === VNC_PORT) && VNC_DISPLAY !== ':7' && VNC_PORT !== '5901' && (!XVNC || await new Promise((r) => { const s = net.connect(Number(VNC_PORT), '127.0.0.1'); s.once('connect', () => { s.destroy(); r(false); }); s.once('error', () => r(true)); })), vst);
  if (!XVNC) console.log('  · SKIP the stop-at-shutdown legs: no Xtigervnc/Xvnc on PATH (nothing is started, so nothing can survive)');
  else {
    const mine = ourXvnc();
    const mineCwd = mine.map((pid) => { try { return fs.readlinkSync(`/proc/${pid}/cwd`); } catch { return null; } });
    check(`the Xvnc listening for it is the one THIS run's server started (pid ${mine.join(',')}, cwd the worktree)`, mine.length === 1 && mineCwd[0] === wt, { mine, mineCwd, wt });
    const session = onDisplayOf(srv).filter((id) => !mine.includes(id.pid));   // B-1279: the server's own tree on our display, read while it runs
    // a child's exit, bounded — resolves at once for one already gone (a listener added after the exit never fires)
    const exitOf = (c, ms = 8000) => (c.exitCode !== null || c.signalCode !== null) ? Promise.resolve() : new Promise((r) => { const t = setTimeout(() => { try { c.kill('SIGKILL'); } catch {} }, ms); c.once('exit', () => { clearTimeout(t); r(); }); });
    // SIGTERM ⇒ server.js shutdown() ⇒ vnc.shutdown(): a throwaway root stops the Xvnc IT started
    const exited = exitOf(srv); srv.kill('SIGTERM'); await exited;
    const gone = await until(() => (ourXvnc().length === 0 && standing(session).length === 0 ? true : null), 8000, 100);
    check(`a SIGTERMed throwaway server stops the Xvnc it started — and its session (${session.length} process(es) on ${VNC_DISPLAY}) dies with the display`, !!gone, { xvnc: ourXvnc(), onDisplay: standing(session).map((id) => id.pid) });
    // CONTROL: the same server WITHOUT the hook (a patched copy — scripts/mutant-copy.mjs, never the checkout)
    const { mutantCopies } = await import('./mutant-copy.mjs');
    const MC = mutantCopies('deskapp-vnc', wt);
    const srvSrc = fs.readFileSync(path.join(wt, 'server.js'), 'utf8');
    const noHook = editAnchor(srvSrc, 'try { vnc.shutdown(); } catch {} ', '', "server.js");
    check('CONTROL: the patched copy really drops the shutdown hook', noHook !== srvSrc && !/vnc\.shutdown\(\)/.test(noHook));
    // its port is taken NOW, not at the suite's start: ~80 s of CDP/fetch/ws traffic later a pre-picked ephemeral
    // port can be some outgoing socket's source port; its output is kept so a control that never answers says why
    const [PORT_CTL] = await freePorts(1);
    const ctlLog = [];
    ctlSrv = spawn(process.execPath, [MC.write('server.js', noHook, 'no-vnc-shutdown')], { cwd: wt, env: { ...srvEnv, PORT: String(PORT_CTL) }, stdio: ['ignore', 'pipe', 'pipe'] });
    ctlSrv.stdout.on('data', (d) => ctlLog.push(String(d))); ctlSrv.stderr.on('data', (d) => ctlLog.push(String(d)));
    const ctlUp = await until(async () => { if (ctlSrv.exitCode !== null || ctlSrv.signalCode !== null) return 'exited'; try { return (await fetch(`http://127.0.0.1:${PORT_CTL}/api/home`)).ok; } catch { return null; } }, 20000, 250);
    const st = ctlUp === true ? await (await fetch(`http://127.0.0.1:${PORT_CTL}/api/vnc/start`, { method: 'POST' })).json() : null;
    const started = (await until(() => { const x = ourXvnc(); return x.length ? x : null; }, 3000, 50)) || [];   // the server's record lands through its writer
    const ctlSession = (await until(() => { const x = onDisplayOf(ctlSrv); return x.length ? x : null; }, 3000, 100)) || [];   // B-1279: the control server's own tree on our display, read while it runs
    const ctlExit = exitOf(ctlSrv); ctlSrv.kill('SIGTERM'); await ctlExit;
    await sleep(1500);
    const survivors = ourXvnc();
    check(`CONTROL: without the hook a SIGTERMed server LEAVES its Xvnc running (started ${started.join(',') || 'none'}, alive after exit: ${survivors.join(',') || 'none'}) — the leak the hook closes`, !!st?.running && started.length === 1 && survivors.length === 1 && survivors[0] === started[0], { ctlUp, st, started, survivors, log: ctlLog.join('').slice(-1500) });
    const itsFiles = desktopFilesOf(path.join(wt, 'data'));
    for (const id of [...survivors.map((p) => idOf(p)).filter(Boolean), ...standing(ctlSession)]) endId(id, 'SIGTERM');   // by identity (B-1279)
    check('…and the suite ends it by evidence (the server\'s own record of its Xvnc on our display + port, the control server\'s own tree), leaving nothing behind', !!(await until(() => (ourXvnc().length === 0 && standing(ctlSession).length === 0 ? true : null), 8000, 100)), { xvnc: ourXvnc(), onDisplay: standing(ctlSession).map((id) => id.pid) });
    const stay = dropFiles(itsFiles);
    check('…nor the file its picture listened at and the note beside it (the hook would have taken them)', itsFiles.length === 2 && stay.length === 0, { itsFiles, stay });
  }
  // r9438 (lane bl-windows): §E's END BY ITS OWN RECORD, judged — a DECOY of this run (a child the suite holds) carries the stub's path in
  // its own argv; the end signals the two recorded identities only, the decoy stands. RED by today's rule (never run: a pattern kill is
  // the law's oldest case): «pkill -KILL -f <the stub's path>» selects every command line that carries the path — the decoy's does
  if (HAVE_DTACH) {
    const decoy = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1 << 30)', LANE_E_STUB], { stdio: 'ignore' });
    await sleep(300);
    const ids = stubIds();
    let decoyArgv = ''; try { decoyArgv = fs.readFileSync(`/proc/${decoy.pid}/cmdline`, 'utf8').split('\0').join(' '); } catch { }
    const stood = ids.filter((id) => sameStart(id.pid, id.starttime)).length;
    const realMaster = recordIds(readStubRecord()).find((id) => id.role === 'master');
    check(`§E's end (r9486): the recorded master (pid ${realMaster ? realMaster.pid : 'none recorded'}) is this run's dtach — ITS OWN command line names this run's scratch socket, the path the suite handed to dtach`, !!realMaster && sameStart(realMaster.pid, realMaster.starttime) && carriesSock(realMaster.pid), { realMaster, sock: LANE_E_SOCK });
    endStub();
    await sleep(200);
    const decoyAlive = decoy.exitCode === null && decoy.signalCode === null;
    const gone = ids.length === 2 && ids.every((id) => !sameStart(id.pid, id.starttime));
    check(`§E's end (r9438): the stub agent and its dtach master — the two identities their OWN record names (${ids.map((i) => `${i.pid}:${i.starttime}`).join(', ') || 'none recorded'}; ${stood} standing before) — ended, SIGTERM first; a DECOY whose command line carries the same path (pid ${decoy.pid}) is NOT signalled`, gone && decoyAlive, { ids, stood, decoyAlive });
    check(`RED (today's line, judged by its rule over our own two processes, never run): «pkill -KILL -f <the stub's path>» selects every command line that carries the path — the decoy's does (${JSON.stringify(decoyArgv.slice(0, 140))}), so today's line would hard-signal it`, decoyArgv.includes(LANE_E_STUB));
    // r9486: THE MASTER's BELT, judged — the same decoy (a process of the suite's own: the stub's path in its argv, NOT this run's socket)
    // planted as a record's master, the shape the stub writes when its parent is not this run's dtach (adopted by whatever reaps orphans)
    const dId = idOf(decoy.pid), planted = { master: { pid: decoy.pid, starttime: dId ? String(dId.starttime) : '' } }, said = [];
    const signalled = endStubFrom(planted, (line) => { said.push(line); console.log(line); });
    await sleep(300);
    const stands = !!dId && sameStart(dId.pid, dId.starttime) && decoy.exitCode === null && decoy.signalCode === null;
    check(`§E's end (r9486): a PLANTED record whose master is a process of the suite's own that does NOT carry this run's socket (the decoy, pid ${decoy.pid}) is NOT signalled and stands — and the run says so in one line`, stands && !carriesSock(decoy.pid) && said.length === 1 && said[0].includes(`pid ${decoy.pid} `), { said, signalled, stands });
    // RED: TODAY's END (364a58abb: the record's two ids, each by its start alone) over the SAME planted record — it signals that master
    const todaysEnd = (r) => { const live = recordIds(r).filter((id) => sameStart(id.pid, id.starttime)); return live.length ? endIdsGraced(live.map(({ pid, starttime }) => ({ pid, starttime })), { graceMs: 2000 }) : []; };
    todaysEnd(planted);
    const ended = !!(await until(() => (decoy.exitCode !== null || decoy.signalCode !== null ? true : null), 3000, 50));
    check(`RED (today's end, 364a58abb's rule — the record's start alone — over the same planted record): it SIGNALS that master, which does not carry the socket (stood before: ${stands}; ended: ${ended}, ${decoy.signalCode || decoy.exitCode})`, stands && ended, { signal: decoy.signalCode, code: decoy.exitCode });
    decoy.kill('SIGKILL');
  }
  { // B-1279 / B-442c (主开发 r12768, slice B1 follow): HERE BOTH HUBS ARE ALREADY ENDED BY THE SUITE'S OWN LEGS — the section above SIGTERMs
    // the hub (its own shutdown of its display session is the subject) and then the control copy — so «the hub among the first end»
    // cannot hold at the run's end, and an earlier place would end the hub before that subject. Judged here instead: both hubs'
    // exits are read (their own SIGTERM legs), the shared end over the roots ends by identity what they left, and a second end finds none
    const gone = (c) => !c || c.exitCode !== null || c.signalCode !== null;
    const first = endsOf([wt, home]), again = endsOf([wt, home]);
    check(`B-1279: both hubs ended by their own legs (the hub ${srv ? srv.pid : null}: ${gone(srv) ? 'exited' : 'STILL ALIVE'}; the control copy ${ctlSrv ? ctlSrv.pid : 'never started'}: ${gone(ctlSrv) ? 'exited or none' : 'STILL ALIVE'}) — the shared end over their roots ended by identity what they left (${first.length}), and a second end finds ${again.length} standing`, gone(srv) && gone(ctlSrv) && again.length === 0, JSON.stringify({ first, again }));
  }
} catch (e) {
  failed++; console.error('  ✗ threw:', e.stack || e.message);
} finally {
  p1.close();
}
console.log(failed ? `\n${failed} FAILED` : '\ndesktop-app window test passed');
process.exit(failed ? 1 : 0);
