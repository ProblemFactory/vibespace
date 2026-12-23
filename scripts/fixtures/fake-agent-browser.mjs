// A FAKE `agent-browser` for the in-process browser suites of lane browser-propose (test-browser-env,
// test-browser-propose) — the shape of test-browser-backend's fake (whose daemons are real `sleep`s, reaped by the
// suite), plus what these two suites judge: the CONFIG a launch ran with (the file `AGENT_BROWSER_CONFIG` names, read at
// the launch) and the launch-view env pair (`AGENT_BROWSER_ARGS` / `AGENT_BROWSER_EXECUTABLE_PATH` — cloak's). Its
// shebang is THIS node; it touches nothing outside `state`. NOT a test-*.mjs (the tier census would demand a tier).
import fs from 'node:fs';
import path from 'node:path';
import { heldEnds, loggedBirths, armEnds } from '../lib/held-ends.mjs';

/** an end that was not sent is said, and reddens a suite that is leaving; one that is over already needs none (主开发 r16406) */
const { endKnown } = heldEnds((name) => console.error(`  ✗ ${name}`));

/** B-a2fc (主开发 r15612): the daemons a fake over `stateDir` started — each logged with its start, so that an end is by identity, never by a
 *  number alone (a daemon it started AGAIN for another client version stands in launches.log too) */
export const startedIn = (stateDir) => loggedBirths(path.join(stateDir, 'launches.log'));

/** B-a2fc: the probes that hang or wait, each by the pid AND start it wrote itself */
export const hungIn = (stateDir) => loggedBirths(path.join(stateDir, 'hung-pids'));

/** 主开发 r16406: what a stand-in started or left hanging is ended when the suite that wrote it leaves: at its end, by a throw, by a stop from outside, by
 *  a hang-up (twelve suites share this file, and none of them heard one). A caller may point the stand-in at another state folder: it names that one in
 *  elsewhere.log of its own. A suite's own `reap` finds them over and says nothing. LIMITS: a SIGKILL runs nothing; a call of the stand-in still under
 *  way then may start one after it, or have started one it has not logged yet: that one ends by itself after its ten minutes. IT ARMS AT IMPORT, before any
 *  listener a suite adds: at a signal the exit runs there and then, so a signal listener a suite adds later never has its turn; its EXIT listeners do. What still stood
 *  is named where it is ended: a suite that forgot its own end does not read green in silence (主开发 r16430) */
const WRITTEN = new Set(), ONES = [[startedIn, 'a browser of the stand-in'], [hungIn, 'a probe that hangs']];
const endIn = (st) => ONES.flatMap(([read, what]) => read(st).filter((id) => endKnown(id, what).ok).map((id) => `${what}, pid ${id.pid}`));
const foldersOf = (own) => { let t = ''; try { t = fs.readFileSync(path.join(own, 'elsewhere.log'), 'utf8'); } catch (e) { if (e.code !== 'ENOENT') throw e; } return [own, ...new Set(t.split('\n').slice(0, -1))]; };
/** a log that cannot be read is said and reddens; it keeps no other folder, and no exit listener of the suite, from its turn */
const tried = (what, run, or) => { try { return run(); } catch (e) { console.error(`  ✗ ${what}: ${e.message}`); if (!process.exitCode) process.exitCode = 1; return or; } };
armEnds(() => {
  const stood = []; for (const own of WRITTEN) for (const st of tried('where the stand-in was pointed is not known', () => foldersOf(own), [own])) stood.push(...tried(`what the stand-in left in ${path.basename(st)} is not ended`, () => endIn(st), []));
  if (stood.length) console.error(`  · still running when the suite left, ended there: ${stood.join(' · ')}`);
});

/** Write the fake into `binDir` (as `agent-browser`) and a fake CloakBrowser `chrome` beside it; returns readers over
 *  the logs the fake writes into `stateDir` (launches / opens / closes).
 *  `launchIdentity` (row B-4112, 主开发 r15062: OPT-IN — some fourteen scripts share this fake, and one that does not ask gets the fake as
 *  it was): a command whose WebMCP value differs from its browser's launch starts that browser again, and `stream status` answers. */
export function writeFakeAgentBrowser(binDir, stateDir, { launchIdentity = false } = {}) {
  fs.mkdirSync(binDir, { recursive: true });
  fs.mkdirSync(stateDir, { recursive: true }); WRITTEN.add(stateDir);
  fs.writeFileSync(path.join(binDir, 'agent-browser'), `#!${process.execPath}
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const st = process.env.FAKE_AB_STATE; const ns = process.env.AGENT_BROWSER_NAMESPACE || 'default';
if (!path.isAbsolute(st || '')) throw new Error('fake: FAKE_AB_STATE names no state folder (' + st + ')');
const OWN = ${JSON.stringify(stateDir)}; if (st !== OWN) fs.appendFileSync(path.join(OWN, 'elsewhere.log'), st + '\\n');   // its caller points it at another folder: the end at the suite's leaving walks that one too (r16406)
const f = path.join(st, ns + '.json');
const writeState = (s) => { const t = f + '.' + process.pid + '.tmp'; fs.writeFileSync(t, JSON.stringify(s)); fs.renameSync(t, f); };   // the fake's state by a temp file of its own process and a rename: no verb's read meets a torn file when two of its processes run at once (lane bl-loop-b, 主开发 r5152)
const read = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const startOf = (pid) => { try { const t = fs.readFileSync('/proc/' + pid + '/stat', 'utf8'); return t.slice(t.lastIndexOf(')') + 2).split(' ')[19]; } catch { return null; } };   // B-a2fc (r15612): each daemon is logged with its start
const still = (s) => s.start != null && startOf(s.pid) === s.start;   // a number that came back is another's process, and one with no start may be: neither is signalled (r16406)
// one that is alive and passed over is said (r16430): this call ends nobody, and what runs there runs on
const mine = (s, call) => { if (!(s && alive(s.pid))) return false; if (still(s)) return true; process.stderr.write('fake: ' + call + ' ends nobody: pid ' + s.pid + (s.start == null ? ' stands in its state with no start' : ' is another process by now') + '\\n'); return false; };
const out = (o) => { process.stdout.write(JSON.stringify(o) + '\\n'); };
const raw = process.argv.slice(2);
const prefix = { exe: process.env.AGENT_BROWSER_EXECUTABLE_PATH || null, args: process.env.AGENT_BROWSER_ARGS || null, pinTab: raw.includes('--pin-tab') };
const argv = raw.filter((x) => x !== '--pin-tab');
// verify r2 (H1): the version THIS client is (FAKE_AB_VERSION — a wrapper standing for another install sets it); the
// daemon it launches records it, and a client of ANOTHER version restarts that daemon (a new pid) the way the real 0.38.x
// does ("Daemon version mismatch detected, restarting..." — measured) — except --version and session info, which never do
const MYV = process.env.FAKE_AB_VERSION || '0.38.1';
// lane browser-admin 2a: EVERY call's launch view, so a suite can judge that a pinned build rides each one
fs.appendFileSync(path.join(st, 'calls.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, verb: argv.slice(0, 2).join(' '), exe: prefix.exe, args: prefix.args, v: MYV, cfg: process.env.AGENT_BROWSER_CONFIG || null, tz: process.env.TZ || null, webmcp: process.env.AGENT_BROWSER_NO_WEBMCP ?? null }) + '\\n'); // lane engine-spi-egress: + the call's AGENT_BROWSER_ARGS · B-9584: + the zone each call names · row B-4112: + the WebMCP pair each call carries
const [a, b] = argv;
const cfgOf = () => { const p = process.env.AGENT_BROWSER_CONFIG; if (!p) return null; try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return { unreadable: p }; } };
// B-0b8c (lane browser-probe-transient): a --version that does not answer. <state>/version-hang = how many probes HANG (a
// count, decremented per probe) or 'always' — ended by the caller's timeout, like the .268 boot's (each hung pid is named in
// <state>/hung-pids with its start, for the suite's reaper: hungIn below); version-fail = how many exit 1 at once with no version ('always' too);
// version-hold = every probe WAITS (polling) until <state>/version-release exists, then answers
const once = (name) => { let h = null; try { h = fs.readFileSync(path.join(st, name), 'utf8').trim(); } catch { } if (h === 'always') return true; if (Number(h) > 0) { fs.writeFileSync(path.join(st, name), String(Number(h) - 1)); return true; } return false; };
if (a === '--version') {
  const nap = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
  if (once('version-hang')) { fs.appendFileSync(path.join(st, 'hung-pids'), JSON.stringify({ pid: process.pid, start: startOf(process.pid) }) + '\\n'); nap(); }
  if (once('version-fail')) { process.stderr.write('fake: no version today\\n'); process.exit(1); }
  if (fs.existsSync(path.join(st, 'version-hold'))) { fs.appendFileSync(path.join(st, 'hung-pids'), JSON.stringify({ pid: process.pid, start: startOf(process.pid) }) + '\\n'); fs.appendFileSync(path.join(st, 'held.log'), process.pid + '\\n'); while (!fs.existsSync(path.join(st, 'version-release'))) nap(10); }
  console.log('agent-browser ' + MYV); process.exit(0);
}
if (a === 'session' && b === 'info' && once('info-refused-' + ns)) { process.stderr.write('fake: the session did not answer\\n'); process.exit(1); }   // row B-4112: a suite may leave a namespace's «is one running?» unanswered (a count, by the state file)
if (a === 'session' && b === 'info') { const s = read(); const act = !!(s && alive(s.pid)); out({ success: true, data: { active: act, namespace: ns, pid: act ? s.pid : null, session: process.env.AGENT_BROWSER_SESSION || null, socketDir: path.join(st, ns, 'run'), version: act ? (s.version || '0.38.1') : null } }); process.exit(0); }
{ const s = read(); if (s && s.version && s.version !== MYV && mine(s, 'a restart')) { process.stderr.write('⚠ Daemon version mismatch detected, restarting...\\n'); try { process.kill(s.pid, 'SIGKILL'); } catch { } const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref(); fs.appendFileSync(path.join(st, 'restarts.log'), JSON.stringify({ ns, from: s.version, to: MYV, oldPid: s.pid, pid: c.pid, start: startOf(c.pid) }) + '\\n'); fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s, pid: c.pid, start: startOf(c.pid), version: MYV, restart: true }) + '\\n'); writeState({ ...s, pid: c.pid, start: startOf(c.pid), version: MYV }); } }
// row B-4112 (主开发 r15036; opt-in, r15062): THE LAUNCH IDENTITY, for the one switch these suites judge — 0.38.2 counts webmcp in a
// browser's launch hash (cli/src/native/actions.rs 324) and a command whose value differs closes the browser and starts it again
// (5060–5096). The value a command asks: the pair it carries (off), else THE DAEMON'S OWN — it inherited the environment of the call that
// spawned it (5011–5018; connection.rs 877). So a pair ADDED to a browser started without it restarts it, one dropped does not. EVERY
// command but session info, --version (both above) and close --all sends the launch first (cli/src/main.rs 1917) — a live view's stream
// status too. An attached session (a CDP url) is another daemon and never launches. A restart here = the browser's number + 1
const LAUNCH_IDENTITY = ${launchIdentity === true};
const mcpOff = ['1', 'true', 'yes'].includes(process.env.AGENT_BROWSER_NO_WEBMCP);
if (LAUNCH_IDENTITY && !(a === 'close' && b === '--all') && !process.env.AGENT_BROWSER_CDP) { const s = read(); if (s && alive(s.pid) && typeof s.webmcpOff === 'boolean') { const asks = mcpOff || s.daemonOff; if (asks !== s.webmcpOff) { const from = s.browserNo; s.browserNo = from + 1; s.webmcpOff = asks; writeState(s); fs.appendFileSync(path.join(st, 'relaunches.log'), JSON.stringify({ ns, verb: argv.slice(0, 2).join(' '), from, to: s.browserNo, asks: asks ? 'off' : 'on' }) + '\\n'); } } }
const tabNew = a === 'tab' && b === 'new';
const winNew = a === 'window' && b === 'new'; // row B-1202: a new window's tab (0.38.2's answer below: a tab label, no targetId)
if (a === 'open' || tabNew || winNew) {
  // row B-1202 (r7964, box row 2308): 0.38.2's «window new» opens a BLANK window and no address there — a suite asks the other answer
  // (a driver that loads it) by the state file «window-new-loads»
  const url = tabNew ? argv[2] : winNew ? (fs.existsSync(path.join(st, 'window-new-loads')) ? (argv[2] || 'about:blank') : 'about:blank') : b;
  let s = read();
  if (!(s && alive(s.pid))) {
    // 主开发 r10773: a suite may hold a launch OPEN — a launch in flight across the person's answer: while <state>/hold-open-<namespace>
    // stands the launch waits (8 s at most), then goes on as ever
    { const hf = path.join(st, 'hold-open-' + ns), t0 = Date.now(); while (fs.existsSync(hf) && Date.now() - t0 < 8000) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 20); }
    if (fs.existsSync(path.join(st, prefix.exe ? 'fail-cloak' : 'fail-plain'))) { process.stderr.write('fake: the browser did not start\\n'); process.exit(1); }
    const c = spawn('sleep', ['600'], { detached: true, stdio: 'ignore' }); c.unref();
    s = { pid: c.pid, start: startOf(c.pid), profile: process.env.AGENT_BROWSER_PROFILE || null, ...prefix, session: process.env.AGENT_BROWSER_SESSION || null, config: cfgOf(), version: MYV, tz: process.env.TZ || null, ...(LAUNCH_IDENTITY ? { webmcpOff: mcpOff, daemonOff: mcpOff, browserNo: 1 } : {}) };   // B-9584 U2b: the zone its browser would get · row B-4112: the launch's WebMCP value, its daemon's own, its browser's number
    writeState(s);
    fs.appendFileSync(path.join(st, 'launches.log'), JSON.stringify({ ns, ...s }) + '\\n');
  }
  const n = (Number((read() || {}).opens) || 0) + 1; const cur = read() || s; cur.opens = n; writeState(cur);
  const targetId = 't-' + ns + '-' + n;
  fs.appendFileSync(path.join(st, 'opens.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, url, targetId, pinTab: prefix.pinTab, verb: tabNew ? 'tab new' : winNew ? 'window new' : 'open' }) + '\\n');
  // the page's title: a suite names it per url in <state>/titles.json (lane browser-propose: the sign-in hint reads url + title)
  let title = ''; try { title = String((JSON.parse(fs.readFileSync(path.join(st, 'titles.json'), 'utf8')) || {})[url] || ''); } catch { title = ''; }
  if (winNew) { out({ success: true, data: { tabId: 't' + n, total: n } }); process.exit(0); } // 0.38.2's measured answer (int361 cut430 measure-b1202-windows)
  out({ success: true, data: { url, targetId, title } }); process.exit(0);
}
// the 2.369.202 integration (lane browser-windows): the keeper binds a holder's new tab in its own window with
// '--pin-tab tab <id> --json' — the binary switches its session to that tab and answers it (the real 0.38.1's shape)
if (a === 'tab' && b && b !== 'new' && b !== 'list' && b !== 'close') { const o = (() => { try { return fs.readFileSync(path.join(st, 'opens.log'), 'utf8').trim().split('\\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })().find((x) => x.targetId === b) || {}; fs.appendFileSync(path.join(st, 'switches.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, targetId: b, pinTab: prefix.pinTab }) + '\\n'); out({ success: true, data: { targetId: b, url: o.url || 'about:blank', title: '' } }); process.exit(0); }
// lane site-reset verify r4 #1: tab list --json — every tab opened in this namespace, the session's last-opened one active
if (a === 'tab' && b === 'list') { const opens = (() => { try { return fs.readFileSync(path.join(st, 'opens.log'), 'utf8').trim().split('\\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } })().filter((o) => o.ns === ns); const sess = process.env.AGENT_BROWSER_SESSION || null; const mine = opens.filter((o) => o.session === sess); const act = mine.length ? mine[mine.length - 1].targetId : null; out({ success: true, data: { tabs: opens.map((o, i) => ({ active: o.targetId === act, label: null, tabId: 't' + (i + 1), targetId: o.targetId, title: '', type: 'page', url: o.url })) } }); process.exit(0); }
if (a === 'get' && b === 'cdp-url') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { cdpUrl: 'ws://127.0.0.1:' + (process.env.FAKE_AB_CDP_PORT || '19222') + '/devtools/browser/fake-' + ns } }); process.exit(0); }
if (a === 'close' && b === '--all') { const s = read(); let closed = 0; if (mine(s, 'close --all')) { try { process.kill(s.pid, 'SIGKILL'); closed = 1; } catch { } } try { fs.unlinkSync(f); } catch { } fs.appendFileSync(path.join(st, 'closes.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, closed }) + '\\n'); out({ success: true, data: { closed, failed: [], sessions: [] } }); process.exit(0); }
// B-fad2 (主开发 r14015): «set viewport W H» under a running browser's pairs — logged (sets.log: the namespace, the session, the size), answered
// as the driver does; with no browser running it fails, as the driver's own set would launch one and the keeper never asks it then
if (a === 'set' && b === 'viewport') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } fs.appendFileSync(path.join(st, 'sets.log'), JSON.stringify({ ns, session: process.env.AGENT_BROWSER_SESSION || null, w: Number(argv[2]), h: Number(argv[3]) }) + '\\n'); out({ success: true, data: { width: Number(argv[2]), height: Number(argv[3]) } }); process.exit(0); }
// row B-4112 (r15062): the live view's ask, for the suite that asked for the launch identity — a running browser's stream port
if (LAUNCH_IDENTITY && a === 'stream' && b === 'status') { const s = read(); if (!(s && alive(s.pid))) { out({ success: false, error: 'fake: no browser' }); process.exit(1); } out({ success: true, data: { enabled: true, port: 19333, connected: false, screencasting: false } }); process.exit(0); }
out({ success: false, error: 'fake agent-browser: unknown verb ' + raw.join(' ') }); process.exit(1);
`, { mode: 0o755 });
  const cloakExe = path.join(binDir, 'cloak-chrome');
  fs.writeFileSync(cloakExe, `#!${process.execPath}\nprocess.exit(0);\n`, { mode: 0o755 });
  const readLog = (name) => { try { return fs.readFileSync(path.join(stateDir, name), 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  return {
    bin: path.join(binDir, 'agent-browser'), cloakExe,
    launches: () => readLog('launches.log'), opens: () => readLog('opens.log'), closes: () => readLog('closes.log'), calls: () => readLog('calls.log'), restarts: () => readLog('restarts.log'), sets: () => readLog('sets.log'),
    /** row B-4112 (with `launchIdentity`): the browsers a differing launch view closed and started again ({ns, verb, from, to, asks}); and a namespace's state */
    relaunches: () => readLog('relaunches.log'), stateOf: (ns) => { try { return JSON.parse(fs.readFileSync(path.join(stateDir, ns + '.json'), 'utf8')); } catch { return null; } },
    /** SIGKILL every daemon the fake started that is still that process (the suite's exit hook). */
    reap: () => tried(`what the stand-in left in ${path.basename(stateDir)} is not ended`, () => { for (const id of startedIn(stateDir)) endKnown(id, 'a browser of the stand-in'); }),
  };
}
