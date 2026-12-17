#!/usr/bin/env node
// r13289 (主开发 r13299 (E)) — THE UNIT'S HEAVY LEG ON A REAL CHROME: browser-level sign-in off by THE PRODUCT'S OWN switch
// (src/browser-verbs.js SIGNIN_OFF_ARG), read on whatever Chrome the machine has. Born as the never-lined probe of r13289 (2)
// (its reading at Chrome 159.0.8154.58: run 7d8c354fb-20261217071643-box). FOUR STARTS, each ended cleanly (CDP Browser.close over
// loopback; a signal only as the fallback, said), the profile's Default/Preferences read after each and judged by THE PRODUCT'S GUARD
// (src/browser-attach.js signinGuard):
//   (a) a NEW folder WITH the switch         signin.allowed false — a Chrome that does NOT know the switch is SAID BY NAME (its version),
//                                            never a silent green and never a red of the unit (主开发 r13299 (E))
//   (b) a NEW folder WITHOUT it              allowed (true, or absent = its default) — the control
//   (c) a folder started WITHOUT, then WITH  false at its second start (an existing profile), on a Chrome that knows it
//   (d) that folder once more WITHOUT        printed, no verdict (nothing of the switch stays: read at 159)
// Each reading prints whole: signin.allowed, signin.allowed_on_next_startup, google.services.account_id (the guard's key —
// expected absent or empty: no Google account is used anywhere), the Chrome version (the browser's own /json/version answer).
// THE ARGV: the suites' law first (test-architecture §47c/§47d: CHROME_QUIET — its background roads off, and its names rule
// resolves every host name but the loopback's to nothing — and CHROME_STORE), then the attach road's
// own (src/browser-attach.js attachArgv), the switch where a case names it, --no-sandbox and --disable-gpu as the suites that start
// Chrome by hand. ONE DIFFERENCE FROM THE ROAD, said: CHROME_QUIET carries --disable-sync, which the attach road never does. In the
// vendor's source at 159.0.8154.58 (account_consistency_mode_manager.cc) signin.allowed is an output computed at every profile load
// without it (150.0.7871.186 the older reading, the same); case (b) is the control — without the switch it must read allowed.
// Started through THE DOOR (scripts/cdp-page-target.mjs launchChrome, §47h). Its own Xvfb on a free display; it signals only its
// own children (endChild), Xvfb by SIGTERM (its socket and lock go with it).
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';   // spawn: its own Xvfb only (Chrome goes through the door)
import { createRequire } from 'node:module';
import { scratchDir, freeDisplay, CHROME_QUIET, CHROME_STORE } from './scratch.mjs';
import { launchChrome } from './cdp-page-target.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279: THE ONE SCRUB of this suite's Chrome start (its temp and runtime folders under its own scratch folder)
const require = createRequire(import.meta.url);
const AT = require('../src/browser-attach.js');
const BE = require('../src/browser-stderr.js');
const VERBS = require('../src/browser-verbs.js');
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (typeof c !== 'boolean') throw new TypeError('ok: its condition is not a boolean'); if (c) { pass++; console.log('  ✓ ' + m); } else { fail++; console.log('  ✗ ' + m + (extra === undefined ? '' : ' — ' + JSON.stringify(extra))); } };
const kids = [];
const done = (code) => { for (const k of kids) endChild(k, 'SIGTERM'); console.log(`\n${fail ? '✗' : '✓'} test-browser-signin-chrome: ${pass} passed, ${fail} failed`); process.exit(code); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const onPath = (n) => { for (const d of String(process.env.PATH || '').split(':')) { if (!d) continue; const p = path.join(d, n); try { if (fs.statSync(p).isFile()) return p; } catch { /* not in this folder */ } } return null; };

const CHROME = AT.CHROME_NAMES.map(onPath).find(Boolean) || null;
const XVFB = onPath('Xvfb');
if (process.platform !== 'linux' || !CHROME || !XVFB) { console.log(`  SKIP — THE LEG DID NOT RUN: it needs linux, a Chrome (${AT.CHROME_NAMES.join(' / ')}) and Xvfb on PATH (Chrome: ${CHROME || 'none'}; Xvfb: ${XVFB || 'none'})`); done(0); }
console.log(`— Chrome ${CHROME} (its version: the browser's own answer, printed at each start)`);

const S = scratchDir('sgnoff-chrome');   // made and stamped with this run (the reaper judges it)
const HOME = path.join(S, 'home'), TMP = path.join(S, 'tmp'), XDG = path.join(S, 'xdg');
for (const d of [HOME, TMP]) fs.mkdirSync(d, { recursive: true });
fs.mkdirSync(XDG, { recursive: true, mode: 0o700 });
const N = freeDisplay(process.pid);
const xvfb = spawn(XVFB, [`:${N}`, '-nolisten', 'tcp', '-screen', '0', '1280x800x24'], { stdio: 'ignore' }); kids.push(xvfb);
process.on('exit', () => { for (const k of kids) endChild(k, 'SIGTERM'); });
const SOCK = `/tmp/.X11-unix/X${N}`;
for (let t = 0; t < 100 && !fs.existsSync(SOCK); t++) await sleep(50);
if (!fs.existsSync(SOCK)) { ok(false, `its own Xvfb came up on :${N} (the socket ${SOCK} within 5 s)`); done(1); }
console.log(`— its own Xvfb on :${N}`);

const SWITCH = VERBS.SIGNIN_OFF_ARG;   // the product's own switch
const BY_HAND = ['--no-sandbox', '--disable-gpu'];
const at = (o, keys) => keys.reduce((v, k) => (v && typeof v === 'object' ? v[k] : undefined), o);
const shown = (v) => (v === undefined ? '(absent)' : JSON.stringify(v));

/** ONE START of `dir`, ended cleanly, then its Preferences read. → {clean, how, allowed, nextStartup, accountId, browser, error} */
async function startOnce(dir, withSwitch) {
  const av = AT.attachArgv({ profileDir: dir, quiet: BE.QUIET_LOG_ARGS, extra: [...BY_HAND, ...(withSwitch ? [SWITCH] : [])] });
  if (!av.ok) return { clean: false, error: `the attach argv refused: ${av.error}` };
  const portFile = path.join(dir, AT.PORT_FILE);
  fs.rmSync(portFile, { force: true });
  const log = fs.openSync(path.join(S, `chrome-${path.basename(dir)}-${kids.length}.log`), 'a');
  const spawnedAt = Date.now();
  const ch = launchChrome(CHROME, [...CHROME_QUIET, ...CHROME_STORE, ...av.argv], { env: { ...driverEnv({ PATH: process.env.PATH, LANG: 'C.UTF-8' }, { runnerNames: false, tmp: TMP, xdg: XDG }), HOME, DISPLAY: `:${N}` }, stdio: ['ignore', log, log] });
  kids.push(ch);
  const exited = new Promise((r) => ch.once('exit', (code, signal) => r({ code, signal }))).finally(() => { try { fs.closeSync(log); } catch { /* closed */ } });   // the door writes Chrome's stderr to it while Chrome lives
  let pv = { state: 'missing' };
  for (let t = 0; t < 400 && pv.state !== 'new' && ch.exitCode === null; t++) {
    try { const st = fs.statSync(portFile); pv = AT.portFileVerdict({ text: fs.readFileSync(portFile, 'utf8'), mtimeMs: st.mtimeMs, spawnedAt }); } catch { /* not written yet */ }
    if (pv.state !== 'new') await sleep(AT.PORT_STEP_MS);
  }
  if (pv.state !== 'new') { endChild(ch, 'SIGKILL'); await exited; return { clean: false, error: `no new ${AT.PORT_FILE} within 20 s (Chrome ${ch.exitCode === null ? 'still running' : 'exited ' + ch.exitCode})` }; }
  let browser = null, pages = 0;
  for (let t = 0; t < 100 && !pages; t++) {   // the profile stands once its first tab is there (≤ 10 s)
    try { browser = (await (await fetch(`http://127.0.0.1:${pv.port}/json/version`)).json()).Browser || null; pages = (await (await fetch(`http://127.0.0.1:${pv.port}/json/list`)).json()).filter((x) => x.type === 'page').length; } catch { /* not answering yet */ }
    if (!pages) await sleep(100);
  }
  await sleep(1000);   // a second for the profile's services past its first tab
  let how = 'Browser.close';
  try {
    const ws = new WebSocket(AT.cdpUrlOf(pv.port, pv.wsPath));
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = () => reject(new Error('the CDP socket did not open')); setTimeout(() => reject(new Error('the CDP socket did not open in 5 s')), 5000); });
    ws.send(JSON.stringify({ id: 1, method: 'Browser.close' }));
  } catch (e) { how = `SIGTERM (Browser.close not sent: ${e.message})`; endChild(ch, 'SIGTERM'); }
  let end = await Promise.race([exited, sleep(20000).then(() => null)]);
  if (!end) { how += ', then SIGKILL at 20 s'; endChild(ch, 'SIGKILL'); end = await exited; }
  const clean = how === 'Browser.close' && end.code === 0;
  let prefs = null, error = null;
  try { prefs = JSON.parse(fs.readFileSync(path.join(dir, 'Default', 'Preferences'), 'utf8')); } catch (e) { error = `Default/Preferences unread (${e.code || e.message})`; }
  return { clean, how: `${how}, exit ${end.code === null ? 'by ' + end.signal : end.code}`, browser, error,
    allowed: at(prefs, ['signin', 'allowed']), nextStartup: at(prefs, ['signin', 'allowed_on_next_startup']), accountId: at(prefs, ['google', 'services', 'account_id']) };
}
const say = (tag, r) => console.log(`  ${tag}: signin.allowed ${shown(r.allowed)} · signin.allowed_on_next_startup ${shown(r.nextStartup)} · google.services.account_id ${shown(r.accountId)} · ${r.browser || 'browser unread'} · ended by ${r.how || '-'}${r.error ? ' · ' + r.error : ''}`);

const A = path.join(S, 'prof-a'), B = path.join(S, 'prof-b'), C = path.join(S, 'prof-c');
console.log('— (a) a NEW folder WITH the switch');
const ra = await startOnce(A, true); say('(a)', ra);
console.log('— (b) a NEW folder WITHOUT it');
const rb = await startOnce(B, false); say('(b)', rb);
console.log('— (c) a folder started WITHOUT, then WITH');
const rc1 = await startOnce(C, false); say('(c) first, without', rc1);
const rc2 = await startOnce(C, true); say('(c) second, with', rc2);
console.log('— (d) that folder once more WITHOUT (a reading, no verdict)');
const rd = await startOnce(C, false); say('(d)', rd);

const all = [ra, rb, rc1, rc2, rd];
ok(all.every((r) => r.clean && !r.error), 'every start came up, ended by Browser.close with exit 0, and left a Preferences file that parses', all.map((r) => r.how || r.error));
const version = ra.browser || rb.browser || 'unread';
const knows = ra.allowed === false;
if (knows) ok(true, `(a) a NEW profile started WITH ${SWITCH} reads signin.allowed false (${version})`);
else console.log(`  · (a) THIS CHROME (${version}) DOES NOT KNOW ${SWITCH}: a new profile started with it reads signin.allowed ${shown(ra.allowed)} — said by name, not a verdict of the unit (主开发 r13299 (E)); (c) is not judged`);
ok(rb.allowed === true || rb.allowed === undefined, '(b) THE CONTROL: a NEW profile started WITHOUT it reads signin.allowed allowed (true, or absent = its default)', { allowed: shown(rb.allowed) });
if (knows) ok((rc1.allowed === true || rc1.allowed === undefined) && rc2.allowed === false, '(c) a profile started first WITHOUT the switch reads allowed, then false at its start WITH it (an existing profile)', { first: shown(rc1.allowed), second: shown(rc2.allowed) });
console.log(`  (d) READ, no verdict: after a start with the switch, a start without it reads signin.allowed ${shown(rd.allowed)} (allowed_on_next_startup ${shown(rd.nextStartup)})`);
const readR = (f) => { try { return { state: 'read', text: fs.readFileSync(f, 'utf8') }; } catch (e) { return e && e.code === 'ENOENT' ? { state: 'absent' } : { state: 'unread', code: e && e.code }; } };
const readsOf = (dir) => { const dirs = {}; for (const e of fs.readdirSync(dir, { withFileTypes: true })) { if (!e.isDirectory()) continue; const prefs = readR(path.join(dir, e.name, AT.SIGNIN_PROFILE_FILES.prefs)), secure = readR(path.join(dir, e.name, AT.SIGNIN_PROFILE_FILES.secure)); if (prefs.state !== 'absent' || secure.state !== 'absent') dirs[e.name] = { prefs, secure }; } return { folder: 'present', localState: readR(path.join(dir, AT.SIGNIN_LOCAL_STATE)), dirs }; };
const judged = [A, B, C].map((d) => AT.signinGuard(readsOf(d)));
ok(judged.every((g) => g.give === true && g.why === 'no-sign-in'), 'THE PRODUCT\'S GUARD reads every folder Chrome wrote here (its Local State, each profile directory\'s Preferences and Secure Preferences; no account anywhere) as «no-sign-in»: the switch is given — the witnesses\' shapes on this Chrome', judged);
done(fail ? 1 : 0);
