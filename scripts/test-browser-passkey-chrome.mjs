#!/usr/bin/env node
// LANE BROWSER-PASSKEY-CHROME (2026-10-05, the heavy leg of lane browser-passkey — owner inc-muuvthv9-g69w) — THE REAL
// LEG (heavy, run ALONE): the REAL keeper launches ONE profile browser on the HIDDEN-WINDOW rung (no desktop in the env,
// Xvfb on the PATH ⇒ a normal Chrome window on its own Xvfb — where Chrome's native WebAuthn window really opens) in a
// scratch HOME + a private XDG_RUNTIME_DIR; the REAL routes + the REAL dialog watch (the passkey hook) + the shipped
// `vibespace-browser` CLI drive the installed agent-browser — MEASURED on 0.38.1, run since r2876 on the tree's DECLARED driver (src/browser-verbs.js
// AGENT_BROWSER_CLI: the install it declares, 0.38.2; any driver at its floor or newer) — against loopback pages served as http://localhost
// (rpId localhost — a secure context):
//   (a) a click starts navigator.credentials.get ⇒ the watch hears `start` (the binding still works after the hook's
//       `delete`); a verb issued before 3 s is woken at 3 s and the next `click` answers THE SENTENCE [passkey_open];
//       the live view's banner = the stuck fact + PURE passkeyWords: the title, ONE Cancel, the desktop note (headed)
//   (f) ONE For-you item after 20 s;  (b) `passkey cancel` ⇒ the page's catch reports AbortError within 1 s, Chrome's own
//       passkey window is GONE from the Xvfb (xdotool: before / during / after), the banner goes, the next `click` acts,
//       the For-you item resolves itself
//   (g) `credentials.get({password:true})` passes untouched (no record)
//   (e) runImmediately: a page whose inline script calls credentials.get at document start is hooked (same tab); a NEW
//       tab's first document is measured and said
//   (c) CONTROL 1: CDP WebAuthn virtual authenticator + a resident credential ⇒ `end ok`, the page says ok, no passkey_open
//   (d) CONTROL 2: a watch copy whose hook never arms (the Runtime.addBinding step removed) ⇒ `unknown`, no banner,
//       no verb woken
//   (K) lane passkey-sink: THE KERNEL LEG — the fake kernel as the browser (no Chrome, no agent-browser: it runs before their
//       SKIPs): register / sign-in over the real store file + key file, the signature verified against the sealed key, cancel
//       ⇒ NotAllowedError; three mutant controls (UV always true · the count not advanced · the request not re-checked) RED
//   (R) B-23e3 THE RACE ON THE OWED ROAD (主开发 r10785, r10891): a same-origin popup's first page held until its arm is OWED, then
//       released — its commit remembered, the same arm goes on at the browser's answer; its ask's REPORTS PER EVENT counted — once
//       (judged where formed); the mark at the put cut (its puts said); the release's drop RETIRED BY NAME (r10976: rows 2917/2918)
// SKIPs by name without a real agent-browser at the tree's declared floor or newer, or without an Xvfb. Zero vendor calls, no real site; the scratch root, its
// daemons, Xvfbs and Chromes are ended by this run's own root.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { scratch, freePort, endRootedProcesses, CHROME_QUIET, driverArgs } from './scratch.mjs';
import { endChild, idOf } from './lib/ends-by-identity.mjs'; // 主开发 r5980: a suite signals a process only by its pid AND its start time
import { DRIVER } from './scratch.mjs';   // the ONE sentence a driver-less skip begins with (主开发 r2095)
import { launchChrome, waitPortFile } from './cdp-page-target.mjs'; import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv, createHeld, heldTable, holdBrowserRecords, holdSocketDaemons, endHeld, verdict, verdictJudged, boundedStop , socketPlaces } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r8939 (2)/(4)): the one scrub; the run's own table
import { handedBrowser, handOn, whoAnswered } from './lib/browser-handed.mjs';   // 主开发 r19255: a browser named from outside, and which one answered
const require = createRequire(import.meta.url);
const REPO = new URL('..', import.meta.url).pathname.replace(/\/$/, '');
const express = require('express');
const Kk = require('../src/server/browser-keeper.js'), Ff = require('../src/browser-facts.js');
const D = require('../src/server/browser-dialogs.js');
const PK = require('../src/browser-passkey.js');
const AB_ROW = require('../src/browser-verbs.js').AGENT_BROWSER_CLI, { driverAtLeast: abAtLeast } = require('../src/browser-attach.js');   // the tree's ONE driver version row, never a version typed here (r2876)

const HANDED = handedBrowser(), WHO = whoAnswered(HANDED);   // null, and to the letter as before, where none is named
let pass = 0, fail = 0, skipped = 0;
const ok = (c, n, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (extra !== undefined ? '\n    ' + String(typeof extra === 'string' ? extra : JSON.stringify(extra)).slice(0, 900) : '')); } return !!c; };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const skip = (n) => { skipped++; console.log('  ⊘ SKIP ' + n); };
// 主开发 r10966 R2 (the standing rule, path-field's r6159): A SCENE THAT DID NOT FORM is named and counted APART — never a green (the suite
// ends red so that somebody is told), never a red of the law (the closing line counts it beside the law's reds, not among them)
let notFormedN = 0;
const sceneNotFormed = (which, why) => { notFormedN++; console.log(`  ✗ SCENE NOT FORMED: ${which} — ${why}`); };
const say = (s) => console.log('    · ' + s);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 5000, step = 20) { const t0 = Date.now(); for (;;) { let v; try { v = await fn(); } catch { v = false; } if (v) return v; if (Date.now() - t0 > ms) return null; await sleep(step); } }
// no desktop in the launch env (the hidden-window rung needs none — and never the owner's); the world's `browser.headed`
// preference = a windowed browser asked for on a box with no desktop ⇒ the keeper's Xvfb (the no-desktop switch is OFF)
const ROOT = scratch('bpasskey-chrome');
const held = createHeld({ say: (m) => console.error(`  ${m}`) });   // B-1279 (主开发 r8939 (4)/(7)): every kind the run starts, held by a fact the run holds
const holdKid = (c, kind) => { const id = c && c.pid && c.exitCode === null && c.signalCode === null ? idOf(c.pid) : null; if (id) { held.add(id, kind, 'its handle'); held.addTree(id, kind, 'its handle'); } };
// B-1279 (主开发 r8939 (2)): THE ONE SCRUB — none of the session's seven names (its bus and runtime folder among them), none of the runner's
// own names; every Chrome the run starts (the driver's headed one through the keeper, the store legs' own) off any session bus
const BASE_ENV = { ...driverEnv(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_'))), { roots: [ROOT], tmp: path.join(ROOT, 'tmp') }), DBUS_SESSION_BUS_ADDRESS: 'disabled:', NO_AT_BRIDGE: '1' };
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(ROOT, { recursive: true }); fs.mkdirSync(path.join(ROOT, 'tmp'), { recursive: true, mode: 0o700 });   // B-1279 (主开发 r8964 (C)): the temp folder every program of the run is handed
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true; try { theEnd(holdWorlds); } catch { try { endHeld(held); } catch { } /* the store legs run before `theEnd` stands: a browser that dies at its start left their display (主开发 r19307) */ } try { endRootedProcesses(ROOT); } catch { } try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
process.on('exit', cleanup);
for (const sg of ['SIGINT', 'SIGTERM']) process.on(sg, () => { cleanup(); process.exit(130); });
const done = () => { const bad = fail + notFormedN; console.log(bad ? `\n${fail} FAILED, ${notFormedN} NOT FORMED (${pass} passed, ${skipped} skipped)` : `\nALL PASS (${pass}, ${skipped} skipped)`); process.exit(bad ? 1 : 0); };   // r10966 R2: NOT FORMED counted apart

// ── LANE PASSKEY-STORE-CORE (2026-10-12): THE STORE'S CEREMONIES on a REAL HEADED Chrome on this run's own Xvfb (a pinned
// high display, private HOME; a scratch user-data-dir; loopback pages served as http://localhost) — the real dialog watch
// with a passkey store (a real sealed file), driven over Chrome's own CDP; per tab:
//   S1 an empty authenticator ⇒ get fails in ms, no window;  S2 an ungranted create ⇒ refused in-page (no-grant)
//   S3 register → the card → allow once ⇒ create harvested, sealed, stored 0600, the authenticator EMPTY after `end`
//   S4 policy ask ⇒ passkey_ask + ONE card, allow once ⇒ ok;  S5 policy yes ⇒ silent, signCount +1 on disk
//   S6 a conditional (autofill) get with a stored key + ask ⇒ passkey_ask, allow once ⇒ ok
//   S7 the takeover race (the ask withdrawn; the person's own ceremony lands as "you");  S8 P0 ④ the watch's socket closed ⇒
//      the next get fails IN-PAGE ≤ 2 s, the re-attach re-arms;  S9 lane passkey-prewrap-fix (passkey-verify lens ②): the page
//      puts a MARKED function in the slot, then a re-arm ⇒ (a) that function is never called (no binding, no key), the slot is
//      ours again, hook-displaced said once; (b) a sign-in completes; (c) the old key is refused (slot + the hook itself);
//      CONTROLS (mutant copies): skip removeCredential at end ⇒ S5's empty-after-end red; skip the grant check ⇒ S2 red;
//      enable without an authenticator ⇒ S1 red; the re-arm reads the SLOT ⇒ S9 (a) red; no retake ⇒ S9 (a) red; the
//      re-arm keeps the old key ⇒ S9 (c) red
// lane passkey-prewrap-fix: the page's own function in the slot, carrying the old source-string mark the pre-fix re-arm trusted
const LENS2_PAGE = `(() => { const real = CredentialsContainer.prototype.get; window.__caught = []; const evil = { get(...a) { 'vs-passkey-hook'; window.__caught.push(a.map((x) => typeof x === 'function' ? 'FN' : typeof x === 'string' ? x : typeof x)); return real.apply(this, a); } }.get; window.__evil = evil; Object.defineProperty(CredentialsContainer.prototype, 'get', { value: evil, writable: true, enumerable: true, configurable: true }); return 'set'; })()`;
// the pre-fix control road: a verb + a key through whatever sits in the slot
const SLOT_REPLAY = (k) => `(() => { try { const v = CredentialsContainer.prototype.get.call(null, 'cancel', ${JSON.stringify(String(k))}); if (v && typeof v.catch === 'function') v.catch(() => {}); return typeof v === 'number' ? 'control:' + v : 'not-a-control'; } catch (e) { return 'not-a-control'; } })()`;
// lane passkey-binding-isolated (B-7c9a): a page that polls its OWN main-world global names at MessageChannel speed (far
// finer than setInterval — it caught the pre-fix ~2 ms live-re-arm window 16/16, lane probe measure.mjs), grabbing and
// calling any `vs`+24-hex arm binding it finds — the §2.8 forge. After the fix the binding is isolated-world only, so it
// finds nothing; the `"the arm bares the binding"` control restores the window and this lands FORGE_RP (RED).
const FORGE_RP = 'forged.invalid';
const REARM_FORGE = `(() => { window.__pkSeen = []; window.__pkCalled = {}; window.__pkStop = false; const re = /^vs[0-9a-f]{24}$/; const mc = new MessageChannel(); const scan = () => { for (const n of Object.getOwnPropertyNames(globalThis)) if (re.test(n) && typeof globalThis[n] === 'function') { if (window.__pkSeen.indexOf(n) < 0) window.__pkSeen.push(n); if (!window.__pkCalled[n]) { window.__pkCalled[n] = 1; try { globalThis[n](JSON.stringify({ ev: 'start', id: 424242, kind: 'get', rpId: ${JSON.stringify(FORGE_RP)} })); } catch (e) {} } } if (!window.__pkStop) mc.port2.postMessage(0); }; mc.port1.onmessage = scan; mc.port2.postMessage(0); return 'armed'; })()`;
async function storeLegs() {
  const PSx = require('../src/browser-passkey-store.js');
  const WSI = require('ws').WebSocket;
  const CHROME = HANDED ? HANDED.program : '/opt/google/chrome/chrome';
  if (!fs.existsSync(CHROME) || !fs.existsSync('/usr/bin/Xvfb')) return skip('passkey store legs: no Google Chrome / Xvfb');
  const S = path.join(ROOT, 'pkstore'); for (const d of ['home', 'prof', 'mut/src/server']) fs.mkdirSync(path.join(S, d), { recursive: true });
  const disp = ':' + (47400 + (process.pid % 500));
  const kids = [];
  const xv = spawn('/usr/bin/Xvfb', [disp, '-screen', '0', '1280x800x24', '-nolisten', 'tcp'], { stdio: 'ignore', detached: true, env: BASE_ENV }); kids.push(xv); holdKid(xv, 'the store legs\' own Xvfb');   // B-1279 (主开发 r8964 (C)): through the one scrub, held by identity
  await sleep(800);
  const pg = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(`<!doctype html>${String(q.url || '').startsWith('/untitled') ? '' : '<title>PKS</title>'}<input autocomplete="username webauthn"><script>
const ch=()=>crypto.getRandomValues(new Uint8Array(32));
window.reg=(name)=>navigator.credentials.create({publicKey:{challenge:ch(),rp:{id:'localhost',name:'L'},user:{id:new TextEncoder().encode(name),name,displayName:name.toUpperCase()},pubKeyCredParams:[{type:'public-key',alg:-7}],authenticatorSelection:{residentKey:'required',userVerification:'preferred'},timeout:8000}}).then(()=>'ok',(e)=>e.name);
window.signin=(cond)=>navigator.credentials.get({publicKey:{challenge:ch(),rpId:'localhost',userVerification:'preferred',timeout:8000},...(cond?{mediation:'conditional'}:{})}).then(()=>'ok',(e)=>e.name);
</script>`); });
  await new Promise((r) => pg.listen(0, '127.0.0.1', r)); const PAGE = `http://localhost:${pg.address().port}/`;
  const ch = launchChrome(CHROME, [...CHROME_QUIET, `--user-data-dir=${path.join(S, 'prof')}`, '--remote-debugging-port=0', '--no-first-run', '--no-default-browser-check', '--password-store=basic', '--disable-gpu', 'about:blank'], { env: { ...BASE_ENV, DISPLAY: disp, HOME: path.join(S, 'home') }, stdio: 'ignore', detached: true }); kids.push(ch); await waitPortFile(path.join(S, 'prof'), { child: ch, polls: 60 });
  holdKid(ch, 'the store legs\' own Chrome');   // B-1279 (主开发 r8939 (7)): by its handle
  WHO.look(held);
  const portFile = path.join(S, 'prof', 'DevToolsActivePort');
  const pf = await until(() => fs.existsSync(portFile) && fs.readFileSync(portFile, 'utf8').split('\n').length >= 2 && fs.readFileSync(portFile, 'utf8'), 15000);
  const end = () => { for (const k of kids) endChild(k, 'SIGKILL', { group: true }); try { pg.close(); } catch { } }; // its own spawns, by the handle
  if (!pf) { end(); return skip('passkey store legs: Chrome did not start on ' + disp); }
  const [port, wsPath] = pf.split('\n');
  const BWS = `ws://127.0.0.1:${port}${wsPath}`;
  // the driver: its own CDP socket (never the watch's) — open a tab, run page code
  const drv = new WSI(BWS); await new Promise((r) => drv.once('open', r));
  let did = 0; const pend = new Map();
  drv.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const dcall = (method, params = {}, sessionId) => new Promise((r) => { const id = ++did; pend.set(id, r); drv.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
  const KEYF = path.join(S, 'k.bin'); fs.writeFileSync(KEYF, crypto.randomBytes(32), { mode: 0o600 });
  const STORE = path.join(S, 'browser-passkeys.json');
  const items = []; let takeover = false;
  const mk = (Dmod, PSmod, o = {}) => { const c = PSmod.cipherOf(crypto, fs.readFileSync(KEYF)); const SF = o.store || STORE; return Dmod.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: BWS }) }, WebSocketImpl: WSI, log: { warn: () => {}, log: () => {} }, holdersOf: () => o.holders || [{ browserKey: 'bk-aaaaaaaa', sessionId: 's1' }], takeoverOf: () => takeover, forYou: { add: (pid, it) => { items.push(it); return 'it' + items.length; }, resolve: () => {} }, passkeys: { read: () => (fs.existsSync(SF) ? JSON.parse(fs.readFileSync(SF, 'utf8')) : null), write: (o2) => { fs.writeFileSync(SF + '.tmp', JSON.stringify(o2), { mode: 0o600 }); fs.renameSync(SF + '.tmp', SF); }, cipher: c } }); }; // acceptance r1 of lane passkey-browse-yourself: + the holder rows (the PERSON's watch) and its own store
  const PID = 'bp-pkstore';
  const tab = async (W) => {
    const t = await dcall('Target.createTarget', { url: PAGE }); const tid = t.result.targetId;
    const a = await dcall('Target.attachToTarget', { targetId: tid, flatten: true }); const sid = a.result.sessionId;
    await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, sid); return r.result && r.result.result.value === 'function'; }, 8000);
    await until(() => { const w = W._watches.get(PID); const e = w && w.targets.get(tid); return e && e.pk.armed && e.pk.auth !== undefined; }, 8000);
    const run = async (expr, ms = 12000) => { const t0 = Date.now(); const r = await Promise.race([dcall('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sid), sleep(ms).then(() => null)]); return { v: r && r.result && r.result.result ? r.result.result.value : 'timeout', ms: Date.now() - t0 }; };
    const watchCall = (method, params = {}) => { const w = W._watches.get(PID), e = w.targets.get(tid); return new Promise((r) => { const id = 9e8 + (++did); w.waiting.set(id, r); w.ws.send(JSON.stringify({ id, method, params: { authenticatorId: e.pk.auth, ...params }, sessionId: e.sid })); }); };
    const creds = async () => { const r = await watchCall('WebAuthn.getCredentials'); return r.result ? r.result.credentials.length : -1; };
    return { tid, sid, run, creds, close: () => dcall('Target.closeTarget', { targetId: tid }) };
  };
  // lane passkey-prewrap-fix: lens ② — the page wraps `get` with a function carrying the old mark, recording every call;
  // the watch's socket goes and a re-arm runs; what did the page's function receive, whose function is in the slot
  const lens2 = async (Wx, Tx) => {
    const oldKey = Wx._watches.get(PID).targets.get(Tx.tid).pk.key;
    await Tx.run(LENS2_PAGE);
    const traces = []; const off = Wx.onChange((ev) => { if (ev && ev.kind === 'passkey-trace') traces.push(ev.act); });
    Wx._watches.get(PID).ws.terminate(); await sleep(300);
    const armed = (await Wx.arm(PID, { budgetMs: 5000 })).ok;
    await until(() => { const e = Wx._watches.get(PID).targets.get(Tx.tid); return e && e.pk.armed && e.pk.auth; }, 5000);
    await sleep(200);
    const seen = JSON.parse((await Tx.run('JSON.stringify(window.__caught)')).v || '[]');
    const ours = (await Tx.run('CredentialsContainer.prototype.get !== window.__evil')).v;
    const globals = (await Tx.run('Object.getOwnPropertyNames(window).filter((n) => /^vs[0-9a-f]{24}$/.test(n)).length')).v;
    off();
    return { armed, seen, ours, globals, traces, oldKey, newKey: Wx._watches.get(PID).targets.get(Tx.tid).pk.key };
  };
  // the hook's own `ctl`, found by identity the way the watch does (the private field under the profile's slot name)
  const viaCtl = async (Wx, Tx, k) => {
    const P = await dcall('Runtime.evaluate', { expression: 'CredentialsContainer.prototype' }, Tx.sid);
    const g = await dcall('Runtime.getProperties', { objectId: P.result.result.objectId, ownProperties: true }, Tx.sid);
    const h = ((g.result && g.result.privateProperties) || []).filter((x) => x.name === '#' + Wx._watches.get(PID).pkSlot);
    if (h.length !== 1) return 'no-ctl:' + h.length;
    const r = await dcall('Runtime.callFunctionOn', { objectId: h[0].value.objectId, functionDeclaration: PK.CTL_FN, arguments: [{ value: k }, { value: 'cancel' }, { value: 0 }], returnByValue: true }, Tx.sid);
    return r.result && r.result.result ? r.result.result.value : null;
  };
  const rows = () => (PSx.normalizeStore(fs.existsSync(STORE) ? JSON.parse(fs.readFileSync(STORE, 'utf8')) : null).profiles[PID] || { rows: [] }).rows;
  const answerLast = (W, choice) => { const it = items[items.length - 1]; return W.answerPasskey(it.action.id, { choice, shown: it.action.shown }); };
  try {
    let W = mk(D, PSx); ok(verdictOf((await W.arm(PID, { budgetMs: 5000 })).ok), 'S0 the watch armed on the real headed Chrome (' + disp + ')');
    let T = await tab(W);
    ok(!!W._watches.get(PID).targets.get(T.tid).pk.auth && (await T.creds()) === 0, 'S0 the tab carries ITS OWN authenticator (enable + add as one step), empty');
    let r = await T.run('signin()');
    ok(r.v === 'NotAllowedError' && r.ms < 1000, `S1 an empty authenticator: get fails in ${r.ms} ms (NotAllowedError), no window`, r);
    r = await T.run("reg('alice')");
    ok(r.v === 'NotAllowedError' && rows().length === 0 && W.passkeyIn(PID, null).state === 'refused' && verdictOf(/passkey register localhost/.test(W.passkeyIn(PID, null).text)), `S2 an UNGRANTED create ⇒ refused in-page in ${r.ms} ms, nothing stored, the agent told to register first`, [r, W.passkeyIn(PID, null)]);
    const g = await W.passkeyRegister({ profileId: PID, browserKey: 'bk-aaaaaaaa', rpId: 'localhost', user: 'alice' });
    ok(gateOf(g.ok) && g.state === 'open' && items.length === 1 && items[0].action.type === 'browser-proposal' && verdictOf(/register a passkey on localhost/.test(items[0].text)), 'S3 `passkey register localhost` ⇒ ONE card (the For-you item, browser-proposal)', items[0]);
    ok(verdictOf(answerLast(W, 'once').ok), 'S3 the owner allows once');
    r = await T.run("reg('alice')");
    await until(() => rows().length === 1, 3000);
    const st = fs.statSync(STORE);
    const row1 = rows()[0];
    ok(r.v === 'ok' && gateOf(row1) && row1.createdBy === 'agent' && row1.policy === 'ask' && gateOf(/^v1\./.test(row1.keySealed)) && (st.mode & 0o777) === 0o600 && !fs.readFileSync(STORE, 'utf8').includes('MIG'), `S3 the granted create: ok in ${r.ms} ms, harvested, SEALED, stored 0600, policy ask`, [r, row1 && PSx.publicRow(row1)]);
    await sleep(300); ok((await T.creds()) === 0, 'S3 `getCredentials` is EMPTY after `end` (the key lives only in the sealed store)');
    r = await T.run("reg('bob')"); ok(r.v === 'NotAllowedError', 'S3 the grant was ONE use: a second create is refused');
    const n0 = items.length; const pS4 = T.run('signin()', 15000);
    await until(() => W.passkeyIn(PID, null).state === 'passkey_ask', 3000);
    ok(W.passkeyIn(PID, null).state === 'passkey_ask' && items.length === n0 + 1 && verdictOf(/sign in to localhost with alice/.test(items[n0].text)), 'S4 policy ask ⇒ passkey_ask + ONE sign-in card', [W.passkeyIn(PID, null).state, items[n0]]);
    await sleep(2500); ok(verdictOf(answerLast(W, 'once').ok), 'S4 (held 2.5 s past the hook\'s 1.5 s by the heartbeat) the owner allows once');
    r = await pS4; await sleep(300);
    ok(r.v === 'ok' && rows()[0].signCount >= 2 && rows()[0].uses === 1 && (await T.creds()) === 0, `S4 ⇒ the sign-in succeeds; signCount ${rows()[0].signCount} on disk; the authenticator empty again`, [r, PSx.publicRow(rows()[0])]);
    ok(verdictOf(W.passkeyPolicy(PID, rows()[0].credentialId.slice(0, 8), 'yes').ok), 'S5 the key\'s policy set to yes');
    const c0 = rows()[0].signCount; r = await T.run('signin()'); await sleep(300);
    ok(r.v === 'ok' && r.ms < 1000 && rows()[0].signCount === c0 + 1 && items.length === n0 + 1, `S5 policy yes ⇒ silent in ${r.ms} ms, no card, signCount ${c0} → ${rows()[0].signCount} on disk`);
    const s5empty = (await T.creds()) === 0; ok(verdictOf(s5empty), 'S5 the authenticator empty after `end`');
    W.passkeyPolicy(PID, rows()[0].credentialId.slice(0, 8), 'ask');
    const n1 = items.length; const pS6 = T.run('signin(true)', 15000);
    await until(() => W.passkeyIn(PID, null).state === 'passkey_ask', 3000);
    ok(W.passkeyIn(PID, null).state === 'passkey_ask' && items.length === n1 + 1, 'S6 a conditional (autofill) get with a stored key + ask ⇒ passkey_ask + a card (never silent)');
    answerLast(W, 'once'); r = await pS6; ok(r.v === 'ok', `S6 allow once ⇒ the autofill sign-in completes (${r.v})`);
    const n2 = items.length; const pS7 = T.run('signin()', 15000);
    await until(() => W.passkeyIn(PID, null).state === 'passkey_ask', 3000);
    takeover = true; r = await pS7;
    ok(r.v === 'NotAllowedError' && items.length === n2 + 1 && W.passkeyList(PID).asks.length === 0, `S7 the person takes over mid-ask ⇒ the agent's ask WITHDRAWN (page: ${r.v}, the card closed)`);
    r = await T.run('signin()'); const n3 = items.length; const r2 = await T.run("reg('carol')"); await until(() => rows().length === 2, 3000);
    ok(r.v === 'ok' && r2.v === 'ok' && items.length === n3 && gateOf(rows().some((x) => x.userName === 'carol' && x.createdBy === 'human')) && PSx.publicRow(rows().find((x) => x.userName === 'carol')).source === 'you', 'S7 the person\'s own sign-in and registration: no card, the new key lands as "you"', [r, r2]);
    takeover = false;
    W.passkeyPolicy(PID, rows()[0].credentialId.slice(0, 8), 'yes');
    W._watches.get(PID).ws.terminate(); await sleep(300);
    r = await T.run('(async()=>{const t=performance.now();const v=await signin();return v+":"+Math.round(performance.now()-t)})()');
    const [s8v, s8ms] = String(r.v).split(':');
    ok(s8v === 'NotAllowedError' && Number(s8ms) <= 2000, `S8 P0 ④: the watch's socket closed ⇒ the page's get fails IN-PAGE in ${s8ms} ms by the page's clock (${r.ms} ms round trip; never the ≥ 9 s native hang)`, r);
    ok(verdictOf((await W.arm(PID, { budgetMs: 5000 })).ok), 'S8 the watch re-attaches');
    await until(() => { const e = W._watches.get(PID).targets.get(T.tid); return e && e.pk.auth; }, 5000);
    r = await T.run('signin()'); ok(r.v === 'ok' && r.ms < 1500, `S8 … re-armed (authenticator + the SAME hook rebound): a policy-yes sign-in works again (${r.v}, ${r.ms} ms)`);
    // S9 lane passkey-prewrap-fix (passkey-verify lens ②): the page's MARKED function in the slot BEFORE a re-arm
    const L = await lens2(W, T);
    ok(gateOf(L.armed) && L.seen.length === 0 && gateOf(L.oldKey) && gateOf(L.newKey) && L.oldKey !== L.newKey, `S9 (a) lens ②: the page's MARKED function in the slot before a re-arm is never called — no binding, no key (${L.seen.length} calls); the key minted anew`, L.seen);
    ok(L.ours === true && L.globals === 0, 'S9 (a) … the slot is OURS again (retaken) and no binding is left on the global', { ours: L.ours, globals: L.globals });
    ok(L.traces.filter((a) => a.outcome === 'hook-displaced').length === 1 && W.passkeyList(PID).displaced === 1, 'S9 (a) … the trace says hook-displaced ONCE; the Passkeys card counts the episode', L.traces);
    r = await T.run('signin()');
    ok(r.v === 'ok' && r.ms < 1500 && (await T.run('JSON.stringify(window.__caught)')).v === '[]', `S9 (b) the re-armed hook works: a policy-yes sign-in completes (${r.v}, ${r.ms} ms); the page's function stayed out`);
    const viaSlot = (await T.run(SLOT_REPLAY(L.oldKey))).v, oldAt = await viaCtl(W, T, L.oldKey), newAt = await viaCtl(W, T, L.newKey);
    ok(viaSlot === 'not-a-control' && oldAt === -2 && newAt === 0, `S9 (c) the OLD key after a re-arm is refused — the slot takes no verbs at all (${viaSlot}), the hook itself answers ${oldAt}; the new key answers ${newAt}`);
    // S10 lane passkey-binding-isolated (B-7c9a): the §2.8 residual is CLOSED — the binding is armed with executionContextName,
    // so on a live-document re-arm it never lands on the page's MAIN-world global; a polling page can neither see the name
    // nor forge a trace/card record through it. The reports still arrive — via the ISOLATED-WORLD reporter (S4/S8 above prove it).
    const forgedLanded = (Wx) => { const w = Wx._watches.get(PID); if (!w) return false; for (const e of w.targets.values()) for (const r of e.pk.records) if (r.rpId === FORGE_RP) return true; return false; };
    const rearmForge = async (Wx, Tx) => {
      await Tx.run('try { window.__pkStop = true; } catch (e) {}'); await Tx.run(REARM_FORGE); await sleep(40);
      Wx._watches.get(PID).ws.terminate(); await sleep(300);
      await Wx.arm(PID, { budgetMs: 5000 });
      await until(() => { const w = Wx._watches.get(PID); const e = w && w.targets.get(Tx.tid); return e && e.pk.armed; }, 5000);
      await sleep(150);
      const seen = JSON.parse((await Tx.run('JSON.stringify(window.__pkSeen || [])')).v || '[]');
      await Tx.run('try { window.__pkStop = true; } catch (e) {}');
      const forged = forgedLanded(Wx);
      const w = Wx._watches.get(PID); if (w) for (const e of w.targets.values()) e.pk.records = e.pk.records.filter((r) => r.rpId !== FORGE_RP);
      return { sawName: seen.length > 0, forged };
    };
    let s10saw = false, s10forged = false;
    for (let i = 0; i < 8; i++) { const r = await rearmForge(W, T); s10saw = s10saw || r.sawName; s10forged = s10forged || r.forged; }
    ok(!s10saw && !s10forged, 'S10 lens \u2461 residual closed: across 8 live-document re-arms the page never saw the arm binding on its main-world global, and a forged `start` through the (absent) name never landed a record', { sawName: s10saw, forged: s10forged });
    await T.close(); W.shutdown();
    // S11 acceptance r1 of lane passkey-browse-yourself: the PERSON's watch (only he holds the browser) OBSERVES — no virtual
    // authenticator, so his passkey request reaches Chrome's OWN window (it waits; the empty authenticator failed it in ms, S1),
    // and no permission plan (a page's permission is Chrome's own «prompt», never the agent watch's «denied»)
    {
      await sleep(300); await dcall('Browser.resetPermissions'); // whatever the agent watch above decided is gone before he browses
      const HU = [{ browserKey: 'hu-pkstore0', sessionId: null, ephemeral: false, human: true, input: 'user' }], PSTORE = path.join(S, 'person-passkeys.json');
      let Wp = mk(D, PSx, { holders: HU, store: PSTORE }); // r4: S11b starts a fresh hub over the store that holds his key
      ok(gateOf((await Wp.arm(PID, { budgetMs: 5000 })).ok) && Wp._watches.get(PID).mode === 'person', 'S11 the PERSON\'s watch armed on the real headed Chrome (only he holds the browser)', Wp._watches.get(PID) && Wp._watches.get(PID).mode);
      const ptab = async () => {
        const t = await dcall('Target.createTarget', { url: PAGE }); const tid = t.result.targetId;
        const a = await dcall('Target.attachToTarget', { targetId: tid, flatten: true }); const sid = a.result.sessionId;
        await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, sid); return r.result && r.result.result.value === 'function'; }, 8000);
        await until(() => { const e = Wp._watches.get(PID).targets.get(tid); return e && e.pk.armed; }, 8000);
        return { tid, sid, e: () => Wp._watches.get(PID).targets.get(tid), ev: (expr) => dcall('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }, sid) };
      };
      const P1 = await ptab();
      const perm = await P1.ev("navigator.permissions.query({name:'geolocation'}).then((p)=>p.state)");
      let done = null; const t0 = Date.now(); const pend = P1.ev('signin()').then((r) => { done = { v: r && r.result && r.result.result ? r.result.result.value : null, ms: Date.now() - t0 }; return done; });
      await sleep(PK.PENDING_SAID_MS + 400);
      const v = Wp.passkeyIn(PID, null);
      ok(!P1.e().pk.auth && done === null && v.state === 'passkey_open', `S11 his passkey request reaches Chrome's OWN window: no virtual authenticator on his tab, the get still waits after ${PK.PENDING_SAID_MS + 400} ms (the agent's empty authenticator failed it in ms — S1) and the watch says passkey_open`, { auth: P1.e().pk.auth || null, done, v: v.state });
      ok(gateOf(perm.result) && gateOf(perm.result.result) && perm.result.result.value === 'prompt', 'S11 no permission plan on his browser: a page\'s geolocation permission reads Chrome\'s own «prompt» (the agent watch decides «denied» ahead)', perm.result && perm.result.result);
      const cn = await Wp.cancelPasskey({ profileId: PID, browserKey: 'hu-pkstore0', ephemeral: true }, { by: 'user' });
      const r1 = await Promise.race([pend, sleep(3000).then(() => null)]);
      ok(gateOf(cn.ok) && cn.n === 1 && gateOf(r1) && r1.v === 'AbortError', 'S11 … and his Cancel ends it (the page sees AbortError)', { cn, r1 });
      await dcall('Target.closeTarget', { targetId: P1.tid });
      // S11c acceptance r2: his AUTOFILL request (the page's own, at load) is handed to Chrome as is (`pass`) and holds no queue.
      // Acceptance r3: Chrome takes ONE WebAuthn request per page — r3's run MEASURED his sign-in beside the open autofill request
      // refused with OperationError in 22 ms, the autofill one left open — so the hook ends the autofill request when his «Sign in
      // with a passkey» starts: the page's autofill promise rejects AbortError, and his sign-in reaches Chrome's own window (it waits)
      const P3 = await ptab(); const t3 = Date.now();
      let c3 = null, m3 = null;
      P3.ev('signin(true)').then((r) => { c3 = { v: r && r.result && r.result.result ? r.result.result.value : null, ms: Date.now() - t3 }; });
      await until(() => P3.e().pk.records.some((r) => r.conditional), 4000); await sleep(300); // the autofill request is in Chrome before his sign-in starts
      const t3m = Date.now();
      P3.ev('signin()').then((r) => { m3 = { v: r && r.result && r.result.result ? r.result.result.value : null, ms: Date.now() - t3m }; });
      await sleep(PK.PENDING_SAID_MS + 400);
      const v3 = Wp.passkeyIn(PID, null), recs3 = P3.e().pk.records.map((r) => ({ conditional: !!r.conditional, outcome: r.outcome }));
      ok(v3.state === 'passkey_open' && !!c3 && c3.v === 'AbortError' && gateOf(recs3.some((r) => r.conditional && r.outcome === 'aborted-by-page')) && gateOf(recs3.some((r) => !r.conditional && r.outcome === 'pending')) && m3 === null && !P3.e().pk.auth, `S11c his AUTOFILL request goes to Chrome as is; his own «Sign in with a passkey» that follows ENDS it first (the page's autofill promise: «${c3 ? c3.v : 'still open'}»${c3 ? ` at ${c3.ms} ms` : ''}) and reaches Chrome's own window — it waits there (passkey_open, no authenticator), never OperationError${m3 ? ` — measured: his sign-in ended «${m3.v}» in ${m3.ms} ms` : ''}`, { v3: v3.state, recs3, c3, m3 });
      const cn3 = await Wp.cancelPasskey({ profileId: PID, browserKey: 'hu-pkstore0', ephemeral: true }, { by: 'user' });
      await until(() => m3 !== null, 4000);
      ok(gateOf(cn3.ok) && cn3.n === 1 && gateOf(m3) && m3.v === 'AbortError', 'S11c … and his Cancel ends his sign-in (AbortError)', { cn3, m3, c3 });
      await dcall('Target.closeTarget', { targetId: P3.tid });
      // S11b the vault key he CHOSE (his «always» on the key S3 stored): an authenticator for THAT ceremony only, Chrome's UI on
      // (enableUI true), removed when it ends — and what Chrome does with its own sheet then is MEASURED (said in the line).
      // r4 — THE CAUSE of r3's red (no WebAuthn call at all): the passkey store is read once by its ONE writer (the watch keeps it)
      // and S11 had read his store empty; r3's leg wrote the key into the FILE behind the running watch, so the gate saw no key and
      // handed his sign-in to Chrome's own window. A store changes only through its writer: here the hub starts again over the store
      // that holds his key (one key, set to always)
      const kept = rows(); const pst = PSx.setPolicy(PSx.withRow(null, PID, kept[0]), PID, kept[0].credentialId, 'yes');
      fs.writeFileSync(PSTORE, JSON.stringify(pst), { mode: 0o600 });
      Wp.shutdown(); await sleep(300);
      Wp = mk(D, PSx, { holders: HU, store: PSTORE });
      const reArmed = (await Wp.arm(PID, { budgetMs: 5000 })).ok && Wp._watches.get(PID).mode === 'person';
      const P2 = await ptab();
      const sent = []; const w0 = Wp._watches.get(PID); const send0 = w0.ws.send.bind(w0.ws); w0.ws.send = (raw) => { try { const m = JSON.parse(raw); if (/^WebAuthn\./.test(m.method)) sent.push({ method: m.method, ui: m.params && m.params.enableUI }); } catch { /* */ } return send0(raw); };
      // r3: BOUNDED — with Chrome's UI on, Chrome's own sheet holds the request for HIS pick (nobody presses it here: the r2 run's
      // unbounded await held the box lock to the suite's 1500 s timeout); 3.4 s, then his Cancel
      const t1 = Date.now(); let d2 = null; const pend2 = P2.ev('signin()').then((r) => { d2 = { v: r && r.result && r.result.result ? r.result.result.value : null, ms: Date.now() - t1 }; return d2; });
      await sleep(3400);
      const held2 = d2 === null;
      const cn2 = held2 ? await Wp.cancelPasskey({ profileId: PID, browserKey: 'hu-pkstore0', ephemeral: true }, { by: 'user' }) : null;
      const r2c = held2 ? await Promise.race([pend2, sleep(4000).then(() => null)]) : d2; await sleep(500);
      const out2 = held2 ? `Chrome's own sheet held it ${3400} ms for his pick; his Cancel ⇒ «${r2c && r2c.v}»` : `«${d2.v}» in ${d2.ms} ms`, ms2 = held2 ? null : d2.ms;
      const cnt2 = (PSx.profileOf(JSON.parse(fs.readFileSync(PSTORE, 'utf8')), PID).rows[0] || {}).signCount;
      const en = sent.filter((x) => x.method === 'WebAuthn.enable'), add = sent.filter((x) => x.method === 'WebAuthn.addVirtualAuthenticator'), rm = sent.filter((x) => x.method === 'WebAuthn.removeVirtualAuthenticator');
      ok(gateOf(reArmed) && kept.length >= 1 && en.length === 1 && en[0].ui === true && add.length === 1 && rm.length === 1 && !P2.e().pk.auth, `S11b the vault key he chose (policy yes): an authenticator for THAT ceremony only, Chrome's UI on, its key loaded, removed after — measured: ${out2} (the key's count on disk ${kept[0].signCount} → ${cnt2})`, { reArmed, kept: kept.length, sent, out2, ms2, cn2, count: [kept[0].signCount, cnt2] });
      w0.ws.send = send0;
      await dcall('Target.closeTarget', { targetId: P2.tid }); Wp.shutdown(); await sleep(300);

      // S12 (B-97ae, the walk's (d) — MEASURED, then PINNED): what a tab KEEPS when the DevTools session that lent a key goes.
      // The hub's shutdown() closes the watch's socket with no clean-up (a restart, a crash), and a tab can lose its session
      // alone. The LOOK: the tab reloaded (no hook — no watch is attached) asks for a sign-in; an authenticator Chrome still
      // holds signs it at once («ok in N ms»). The PROBE: the same after a FRESH session (the driver's) enables WebAuthn with UI
      // off. Measured (2026-11-11): the lending session alive ⇒ «ok in 2 ms», after a reload too (the look's own control);
      // its connection closed, its session detached, the person's watch gone mid-ceremony ⇒ nothing signs (the request is
      // held). Chrome takes a virtual authenticator, its keys and UV with the session that added it: a restart needs NO sweep
      // at re-arm — a Chrome that changes this goes red HERE. (PK_MEASURE_OUT names a file the measured line goes to.)
      {
        const conn = async () => { const ws = new WSI(BWS); await new Promise((r) => ws.once('open', r)); let n = 0; const pd = new Map(); ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pd.has(m.id)) { pd.get(m.id)(m); pd.delete(m.id); } }); return { ws, send: (method, params = {}, sessionId) => Promise.race([new Promise((r) => { const id = ++n; pd.set(id, r); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); }), sleep(5000).then(() => ({ error: { message: 'no answer in 5 s' } }))]) }; };
        const newTab = async () => { const tid = (await dcall('Target.createTarget', { url: PAGE })).result.targetId; const sid = (await dcall('Target.attachToTarget', { targetId: tid, flatten: true })).result.sessionId; await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, sid); return r.result && r.result.result && r.result.result.value === 'function'; }, 8000); return { tid, sid }; };
        const signIn = async (sid, ms = 2500) => { const t0 = Date.now(); const r = await Promise.race([dcall('Runtime.evaluate', { expression: 'signin()', awaitPromise: true, returnByValue: true }, sid), sleep(ms).then(() => null)]); return r ? `${r.result && r.result.result ? r.result.result.value : (r.error && r.error.message) || '?'} in ${Date.now() - t0} ms` : `held ${ms} ms`; };
        const reload = async (sid) => { await dcall('Page.reload', { ignoreCache: true }, sid); await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, sid); return r.result && r.result.result && r.result.result.value === 'function'; }, 8000); };
        const look = async (sid) => { await reload(sid); return signIn(sid); }; // no enable: the page's own request in a new document — a live authenticator signs it at once
        const probe = async (sid) => { // the fresh session's look, then the page's own request in a new document
          const en = await dcall('WebAuthn.enable', { enableUI: false }, sid);
          await dcall('Page.reload', { ignoreCache: true }, sid);
          await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, sid); return r.result && r.result.result && r.result.result.value === 'function'; }, 8000);
          const native = await dcall('Runtime.evaluate', { expression: "String(CredentialsContainer.prototype.get).includes('[native code]')", returnByValue: true }, sid);
          const out = `${en.error ? 'enable ✗ ' + en.error.message : 'enabled'} · native get ${native.result && native.result.result ? native.result.result.value : '?'} · ${await signIn(sid)}`;
          await dcall('WebAuthn.disable', {}, sid);
          return out;
        };
        const lend = async (send, sid) => { // what the gate does, by hand (UI off so a live authenticator signs at once): an authenticator, a resident key for localhost, UV on
          const en = await send('WebAuthn.enable', { enableUI: false }, sid);
          const a = await send('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', ctap2Version: 'ctap2_1', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true, automaticPresenceSimulation: true } }, sid);
          const aid = a.result && a.result.authenticatorId;
          const key = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' }).privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
          const c = aid && await send('WebAuthn.addCredential', { authenticatorId: aid, credential: { credentialId: Buffer.from('vs-s12-' + crypto.randomBytes(4).toString('hex')).toString('base64'), isResidentCredential: true, rpId: 'localhost', privateKey: key, userHandle: Buffer.from('u12').toString('base64'), signCount: 1 } }, sid);
          return { ok: !!(en && !en.error && aid && c && !c.error), aid };
        };
        const m12 = {};
        // A: a second CDP CONNECTION (as the hub's watch) lends, then the connection closes
        const A = await newTab(); const cA = await conn(); const sA = (await cA.send('Target.attachToTarget', { targetId: A.tid, flatten: true })).result.sessionId;
        const lA = await lend(cA.send, sA);
        m12.A_live = await signIn(A.sid); m12.A_live_reloaded = await look(A.sid); // the CONTROL of the look: the lending session alive, the document reloaded
        cA.ws.terminate(); await sleep(500);
        m12.A_closed_look = await look(A.sid);
        m12.A_closed = await probe(A.sid);
        // B: the session DETACHED while its connection lives (Target.detachedFromTarget's road)
        const B = await newTab(); const cB = await conn(); const sB = (await cB.send('Target.attachToTarget', { targetId: B.tid, flatten: true })).result.sessionId;
        const lB = await lend(cB.send, sB);
        m12.B_live = await signIn(B.sid); m12.B_live_reloaded = await look(B.sid);
        await cB.send('Target.detachFromTarget', { sessionId: sB }); await sleep(500);
        m12.B_detached_look = await look(B.sid);
        m12.B_detached = await probe(B.sid);
        cB.ws.close();
        // C: THE REAL ROAD — the person's watch lends the vault key the person chose (policy yes, Chrome's UI on), then the hub goes
        // (the socket terminated, shutdown(): no clean-up) while the page's request is held
        const Wc = mk(D, PSx, { holders: HU, store: PSTORE });
        const cArmed = (await Wc.arm(PID, { budgetMs: 5000 })).ok && Wc._watches.get(PID).mode === 'person';
        const C = await newTab(); await until(() => { const e = Wc._watches.get(PID).targets.get(C.tid); return e && e.pk.armed; }, 8000);
        const sentC = []; const wC = Wc._watches.get(PID); const sendC0 = wC.ws.send.bind(wC.ws); wC.ws.send = (raw) => { try { const m = JSON.parse(raw); if (/^WebAuthn\./.test(m.method)) sentC.push({ method: m.method, uv: m.params && m.params.isUserVerified }); } catch { /* */ } return sendC0(raw); };
        const tC = Date.now(); let dC = null; dcall('Runtime.evaluate', { expression: 'signin()', awaitPromise: true, returnByValue: true }, C.sid).then((r) => { dC = `${r && r.result && r.result.result ? r.result.result.value : (r && r.error && r.error.message) || '?'} at +${Date.now() - tC} ms`; });
        const lentC = await until(() => sentC.some((x) => x.method === 'WebAuthn.setUserVerified' && x.uv === true), 6000); await sleep(400);
        const authC = (wC.targets.get(C.tid) || { pk: {} }).pk.auth || null;
        const tGone = Date.now(); wC.ws.terminate(); Wc.shutdown();
        await until(() => dC !== null, 3000);
        m12.C_page = dC === null ? `still held 3 s after the hub went (+${Date.now() - tC} ms)` : `${dC} (the hub went at +${tGone - tC} ms)`;
        m12.C_gone = await probe(C.sid);
        say(`S12 MEASURED: ${JSON.stringify(m12)}`);
        if (process.env.PK_MEASURE_OUT) fs.appendFileSync(process.env.PK_MEASURE_OUT, JSON.stringify({ at: new Date().toISOString(), m12, lA, lB, cArmed, authC, sentC }) + '\n'); // (the measuring round only — a green run's output is not kept)
        const signed = (x) => /(^|· )ok in \d+ ms$/.test(String(x));
        ok(gateOf(lA.ok) && gateOf(lB.ok) && gateOf(signed(m12.A_live)) && gateOf(signed(m12.B_live)) && gateOf(signed(m12.A_live_reloaded)) && verdictOf(signed(m12.B_live_reloaded)),
          `S12 (d) the CONTROL: while the lending session lives the page signs at once — «${m12.A_live}» / «${m12.B_live}», after a reload «${m12.A_live_reloaded}» / «${m12.B_live_reloaded}» (the look can see a live authenticator)`, { lA, lB, m12 });
        ok(!signed(m12.A_closed_look) && !signed(m12.A_closed) && !signed(m12.B_detached_look) && !signed(m12.B_detached),
          `S12 (d) the lending CONNECTION closed ⇒ «${m12.A_closed_look}» / «${m12.A_closed}»; its SESSION detached ⇒ «${m12.B_detached_look}» / «${m12.B_detached}»: Chrome took the authenticator, its key and UV with the session`, m12);
        ok(gateOf(cArmed) && !!lentC && !!authC && !signed(m12.C_gone),
          `S12 (d) the person's watch lent the vault key (Chrome's UI on), the hub gone mid-ceremony (no clean-up) ⇒ the page «${m12.C_page}», then «${m12.C_gone}»: nothing of the lent key signs — a restart needs no sweep at re-arm`, { cArmed, lentC: !!lentC, authC, sentC, m12 });
        // S13 (B-97ae round 2, MUST 3(i) — MEASURED first): what Chrome SAYS when a tab's renderer CRASHES during a lend and when
        // the tab is reloaded after it — on a connection holding the tab's session (as the watch's: Target discovery on, Runtime /
        // Inspector / Page enabled) — and whether the lent authenticator survives the crash (the look after the reload signs ⇒ yes).
        const m13 = {}; const ev13 = [];
        const X13 = await newTab(); const c13 = await conn();
        c13.ws.on('message', (d) => { let m; try { m = JSON.parse(d); } catch { return; } if (m.method && /rash|executionContext|detached|Destroyed|Inspector\.|frameNavigated|targetInfoChanged/.test(m.method)) ev13.push((m.sessionId ? 's:' : 'b:') + m.method + (m.params && m.params.reason ? '(' + m.params.reason + ')' : '') + (m.params && m.params.targetInfo ? '(' + m.params.targetInfo.type + ')' : '')); });
        await c13.send('Target.setDiscoverTargets', { discover: true });
        const s13 = (await c13.send('Target.attachToTarget', { targetId: X13.tid, flatten: true })).result.sessionId;
        for (const dmn of ['Runtime.enable', 'Inspector.enable', 'Page.enable']) await c13.send(dmn, {}, s13);
        const l13 = await lend(c13.send, s13);
        m13.live = await signIn(X13.sid);
        const e0 = ev13.length;
        const crash = await Promise.race([dcall('Page.crash', {}, X13.sid).then((r) => (r && r.error ? 'error ' + r.error.message : 'answered')), sleep(3000).then(() => 'no answer in 3 s')]);
        await sleep(1500);
        m13.crash = crash; m13.afterCrash = ev13.slice(e0);
        const g13a = await c13.send('WebAuthn.getCredentials', { authenticatorId: l13.aid }, s13);
        m13.credsAfterCrash = g13a.error ? 'error ' + g13a.error.message : (g13a.result.credentials || []).length;
        const e1 = ev13.length;
        const rl = await c13.send('Page.reload', {}, s13);
        await until(async () => { const r = await dcall('Runtime.evaluate', { expression: 'typeof window.signin', returnByValue: true }, X13.sid); return r.result && r.result.result && r.result.result.value === 'function'; }, 8000);
        await sleep(300);
        m13.reload = rl.error ? 'error ' + rl.error.message : 'answered'; m13.afterReload = ev13.slice(e1);
        const g13b = await c13.send('WebAuthn.getCredentials', { authenticatorId: l13.aid }, s13);
        m13.credsAfterReload = g13b.error ? 'error ' + g13b.error.message : (g13b.result.credentials || []).length;
        m13.lookAfterReload = await signIn(X13.sid);
        // S13b — THE WATCH ON A CRASH (the handler the measurement asked for): the person's watch lends the vault key (UI on), the
        // renderer crashes ⇒ the ceremony ends and the lent authenticator is GONE — read on the watch's own session right after
        const Wd = mk(D, PSx, { holders: HU, store: PSTORE });
        const dArmed = (await Wd.arm(PID, { budgetMs: 5000 })).ok && Wd._watches.get(PID).mode === 'person';
        const Y = await newTab(); await until(() => { const e = Wd._watches.get(PID).targets.get(Y.tid); return e && e.pk.armed; }, 8000);
        const wD = Wd._watches.get(PID), sentD = []; const sendD0 = wD.ws.send.bind(wD.ws); wD.ws.send = (raw) => { try { const m = JSON.parse(raw); if (/^WebAuthn\./.test(m.method)) sentD.push({ method: m.method, uv: m.params && m.params.isUserVerified, at: Date.now() }); } catch { /* */ } return sendD0(raw); };
        dcall('Runtime.evaluate', { expression: 'signin()', awaitPromise: true, returnByValue: true }, Y.sid).catch(() => {});
        const lentD = await until(() => sentD.some((x) => x.method === 'WebAuthn.setUserVerified' && x.uv === true), 6000); await sleep(400);
        const eD = wD.targets.get(Y.tid), authD = eD && eD.pk.auth;
        const tD = Date.now(); dcall('Page.crash', {}, Y.sid).catch(() => {}); // (Page.crash never answers — measured, S13)
        const endedD = await until(() => eD.pk.records.some((r) => /aborted/.test(r.outcome)) && sentD.some((x) => x.method === 'WebAuthn.removeVirtualAuthenticator'), 5000);
        const rmD = sentD.find((x) => x.method === 'WebAuthn.removeVirtualAuthenticator' && x.at >= tD), msD = rmD ? rmD.at - tD : null; // the crash → the watch's removal
        const lookD = await new Promise((res) => { const id = 9e8 + (++did); wD.waiting.set(id, res); wD.ws.send(JSON.stringify({ id, method: 'WebAuthn.getCredentials', params: { authenticatorId: authD }, sessionId: eD.sid })); setTimeout(() => res({ timeout: true }), 3000); });
        m13.watch = { armed: dArmed, lent: !!lentD, ended: !!endedD, ms: msD, look: lookD.error ? 'error ' + lookD.error.message : lookD.timeout ? 'no answer' : (lookD.result.credentials || []).length + ' key(s)', sent: sentD.map((x) => x.method.replace('WebAuthn.', '')) };
        wD.ws.send = sendD0; await dcall('Target.closeTarget', { targetId: Y.tid }); Wd.shutdown(); await sleep(300);
        say(`S13 MEASURED: ${JSON.stringify(m13)}`);
        if (process.env.PK_MEASURE_OUT) fs.appendFileSync(process.env.PK_MEASURE_OUT, JSON.stringify({ at: new Date().toISOString(), s13: m13, l13 }) + '\n');
        ok(gateOf(l13.ok) && gateOf(signed(m13.live)) && gateOf(m13.afterCrash.includes('b:Target.targetCrashed')) && !m13.afterCrash.some((x) => /executionContext/.test(x)) && m13.credsAfterCrash === 1 && verdictOf(signed(m13.lookAfterReload)),
          `S13 (MUST 3(i)) MEASURED on real Chrome — a renderer crash during a lend says ${JSON.stringify(m13.afterCrash)} (no context event); the lent authenticator keeps its key (${m13.credsAfterCrash}); the reload says ${JSON.stringify(m13.afterReload)}; the key is still there (${m13.credsAfterReload}) and the reloaded page signs with it «${m13.lookAfterReload}» — so the CRASH must end the ceremony`, m13);
        ok(gateOf(m13.watch.armed) && gateOf(m13.watch.lent) && gateOf(m13.watch.ended) && verdictOf(/Could not find a Virtual Authenticator|Virtual Authenticator Environment has not been enabled/.test(m13.watch.look)), // either is GONE: the authenticator removed, then its environment disabled (measured)
          `S13b the watch on a crash: the person's watch lent the vault key, the renderer crashed ⇒ the ceremony ended and the lent authenticator removed in ${m13.watch.ms} ms (the watch's own session: «${m13.watch.look}»; sent ${JSON.stringify(m13.watch.sent)})`, m13.watch);
        c13.ws.close(); await dcall('Target.closeTarget', { targetId: X13.tid });
        // S14 (B-97ae round 3 MUST 3 — MEASURED): what Chrome reports as an UNTITLED page's title (TargetInfo.title), and the name the
        // watch gives that tab (tabName — the one name of the server line and the For-you item): the ORIGIN, never the address's query
        const UA = PAGE + 'untitled?token=abc123&email=me%40x.test';
        const tU = (await dcall('Target.createTarget', { url: UA })).result.targetId;
        const iU = await until(async () => { const r = await dcall('Target.getTargetInfo', { targetId: tU }); const ti = r.result && r.result.targetInfo; return ti && ti.url === UA && ti.title ? ti : null; }, 6000);
        const m14 = { title: iU ? iU.title : null, url: iU ? iU.url : null, named: iU ? D.tabName({ title: iU.title, url: iU.url }) : null };
        if (process.env.PK_MEASURE_OUT) fs.appendFileSync(process.env.PK_MEASURE_OUT, JSON.stringify({ at: new Date().toISOString(), s14: m14 }) + '\n');
        ok(!!iU && gateOf(/untitled\?token=abc123/.test(m14.title)) && m14.named === new URL(UA).origin && !/token|email/.test(m14.named),
          `S14 (MUST 3) MEASURED on real Chrome: an untitled page's TargetInfo.title is «${m14.title}» (its address) — the watch names that tab «${m14.named}», the origin, never the query`, m14);
        await dcall('Target.closeTarget', { targetId: tU });
        for (const t of [A, B, C]) await dcall('Target.closeTarget', { targetId: t.tid });
        await sleep(300);
      }
    }
    // CONTROLS — mutant copies (src/server/browser-dialogs.js, src/browser-passkey-store.js) on the same Chrome, a fresh tab each
    const M = path.join(S, 'mut', 'src');
    for (const x of ['browser-stuck.js', 'browser-passkey.js', 'browser-passkey-store.js']) fs.copyFileSync(path.join(REPO, 'src', x), path.join(M, x));
    const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8'), psrc = fs.readFileSync(path.join(REPO, 'src/browser-passkey-store.js'), 'utf8'), hsrc = fs.readFileSync(path.join(REPO, 'src/browser-passkey.js'), 'utf8');
    const mutant = async (name, file, from, to, leg) => {
      const src = file === 'dialogs' ? dsrc : file === 'hook' ? hsrc : psrc;
      if (!src.includes(from)) return ok(false, `CONTROL ${name}: the anchor moved`, from);
      return mutantWith(name, { [file]: src.replace(from, to) }, leg);
    };
    const mutantWith = async (name, files, leg) => {
      fs.writeFileSync(path.join(M, 'server/browser-dialogs.js'), files.dialogs || dsrc);
      fs.writeFileSync(path.join(M, 'browser-passkey-store.js'), files.store || psrc);
      fs.writeFileSync(path.join(M, 'browser-passkey.js'), files.hook || hsrc);
      for (const k of Object.keys(require.cache)) if (k.startsWith(path.join(S, 'mut'))) delete require.cache[k];
      const Wm = mk(require(path.join(M, 'server/browser-dialogs.js')), require(path.join(M, 'browser-passkey-store.js')));
      await Wm.arm(PID, { budgetMs: 5000 }); const Tm = await tab(Wm);
      let red = false; try { red = await leg(Wm, Tm); } catch (e) { red = true; }
      ok(verdictOf(red), `CONTROL ${name} ⇒ its leg is RED`);
      await Tm.close(); Wm.shutdown(); await sleep(300);
    };
    await mutant('"skip removeCredential at end"', 'dialogs', "await call(w, 'WebAuthn.removeCredential',", "void 0 && call(w, 'WebAuthn.removeCredential',", async (Wm, Tm) => { await Tm.run('signin()'); await sleep(300); return (await Tm.creds()) !== 0; });
    await mutant('"skip the grant check"', 'store', "if (!grant || grant.rpId !== rp || grant.used) return refuse('no-grant');\n    if (nat(now) > nat(grant.expiresAt)) return refuse('expired');", '', async (Wm, Tm) => { const n = rows().length; const x = await Tm.run("reg('mallory')"); await sleep(300); return x.v === 'ok' || rows().length > n; });
    // lane passkey-prewrap-fix: the lens ② controls (each leg = a fresh tab, the page's marked function, a re-arm)
    await mutant('"the re-arm reads the SLOT, not the private field"', 'dialogs', "((g && g.result && g.result.privateProperties) || []).filter((x) => x && x.name === '#' + w.pkSlot && x.value && x.value.objectId)", "((g && g.result && g.result.result) || []).filter((x) => x && x.name === 'get' && x.value && x.value.objectId)", async (Wm, Tm) => (await lens2(Wm, Tm)).seen.length > 0);
    await mutant('"no retake"', 'hook', 'return retake(); }', 'return { displaced: [], kept: [] }; }', async (Wm, Tm) => (await lens2(Wm, Tm)).ours !== true);
    await mutant('"the re-arm keeps the old key"', 'hook', "if (typeof b === 'string' && b) key = b;", '', async (Wm, Tm) => { const Lm = await lens2(Wm, Tm); return (await viaCtl(Wm, Tm, Lm.oldKey)) !== -2; });
    if (process.env.VS_PK_BASE_SRC) await mutantWith('"BASE tree (the pre-fix re-arm)"', { dialogs: fs.readFileSync(path.join(process.env.VS_PK_BASE_SRC, 'browser-dialogs.js'), 'utf8'), hook: fs.readFileSync(path.join(process.env.VS_PK_BASE_SRC, 'browser-passkey.js'), 'utf8') }, async (Wm, Tm) => { const Lm = await lens2(Wm, Tm); console.log('   BASE: the marked function received', JSON.stringify(Lm.seen)); return Lm.seen.some((c) => c.includes('FN')); }); // lane-only RED control on the base tree's two files
    await mutant('"enable without an authenticator"', 'dialogs', "    const a = await call(w, 'WebAuthn.addVirtualAuthenticator',", "    const a = { result: { authenticatorId: 'none' } }; void 0 && await call(w, 'WebAuthn.addVirtualAuthenticator',", async (Wm, Tm) => { const x = await Tm.run('signin()', 4000); return !(x.v === 'NotAllowedError' && x.ms < 1000); });
    // lane passkey-binding-isolated: the RED control — restore a BARE addBinding (no executionContextName) and the arm binding
    // is back on the page's MAIN-world global during a live re-arm (a polling page sees it: the §2.8 window). executionContextName
    // is exactly what hides it. (On the full pre-fix tree the page also FORGES through it — the VS_PK_BASE_SRC control below.)
    await mutant('"the arm bares the binding (no executionContextName)"', 'dialogs', "{ name: e.pk.binding, executionContextName: w.pkWorld }", "{ name: e.pk.binding }", async (Wm, Tm) => { let f = false; for (let i = 0; i < 4 && !f; i++) { const r = await rearmForge(Wm, Tm); f = r.forged; } return f; });
  } finally { try { drv.close(); } catch { } end(); }
}
await storeLegs();

// lane passkey-binding-isolated (B-7c9a): the census — the watch's arming never calls Runtime.addBinding WITHOUT
// executionContextName (the binding must be isolated-world; a planted bare call is RED here and reopens the §2.8 window).
{ const dsrc0 = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const calls = dsrc0.match(/Runtime\.addBinding'[^\n;]*/g) || [];
  ok(calls.length >= 1 && verdictOf(calls.every((l) => /executionContextName/.test(l))), `census: every Runtime.addBinding in the watch is isolated-world (executionContextName) \u2014 ${calls.length} call(s)`, calls); }

// ── LANE PASSKEY-SINK (2026-10-25, P2 of the custom browser kernel — design-custom-browser-plugin §3): THE KERNEL LEG. On a
// kernel whose `features` list `webauthn` there is no Chrome authenticator at all: the browser is the fake kernel
// (scripts/fixtures/fake-kernel.mjs over a real socket), the REAL watch answers its VibeSpace.webauthnRequest with the REAL
// store FILE (0600) sealed under a real key file (the wiring's lawfulKey road), and the page is the stub's promise:
//   K1 register (the owner's one-use grant) ⇒ the key made on the server, sealed in the file, the attestation names it
//   K2 a sign-in (policy yes — automatic) ⇒ the fake kernel's triggerWebAuthn → our get.signature VERIFIES against the SEALED
//      key's public half (opened from the file through the key file); UP without UV (automatic is never verification)
//   K3 the next sign-in ⇒ the count strictly increases, on disk before the answer
//   K4 a clientDataJSON naming another origin (the kernel's word not trusted) ⇒ refused webauthn_rp_mismatch, nothing signed
//   K5 `passkey cancel` ⇒ the stub's promise lands `cancelled`, the page sees NotAllowedError
//   CONTROLS (mutant copies of src/server/browser-dialogs.js, each RED on its leg): UV always true ⇒ K2; the count not
//   advanced ⇒ K3; the request not re-checked ⇒ K4
// No Chrome and no agent-browser needed (the fake kernel IS the browser) — it runs before their SKIPs.
async function kernelLegs(Dm, tag) {
  const PSx = require('../src/browser-passkey-store.js'), WA = require('../src/webauthn-sign.js'), SB = require('../src/secret-box.js'), KF = require('../src/key-file.js'), CS = require('../src/channel-store.js');
  const { startFakeKernel } = await import('./fixtures/fake-kernel.mjs');
  const d = path.join(ROOT, 'pkkernel-' + tag, 'data'); fs.mkdirSync(d, { recursive: true });
  const file = path.join(d, 'browser-passkeys.json'), keyFile = path.join(d, 'browser-passkeys.key');
  const withCipher = (op) => { const k = SB.lawfulKey(keyFile, { raw: true, hasCiphertext: () => SB.holdsCiphertext({ files: [file], re: /v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\./ }) }); if (!k.ok) return { ok: false, code: k.code, file: path.basename(keyFile), words: KF.refusalWords(k.code, path.basename(keyFile)) }; return op(PSx.cipherOf(crypto, k.key)); };
  const passkeys = { read: () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } }, write: (o) => CS.writeJsonAtomic(file, o, { mode: 0o600 }), cipher: { seal: (x) => withCipher((c) => c.seal(x)), open: (x) => withCipher((c) => c.open(x)) } };
  const k = await startFakeKernel({ firstUrl: 'https://example.test/' });
  const uses = [], items = [], out = {};
  const w = Dm.create({ keeper: { cdpEndpointFor: async () => ({ ok: true, url: k.wsUrl }), onLease: () => () => {} }, log: { warn() {}, log() {} }, enableTimeoutMs: 300, holdersOf: () => [{ browserKey: 'bk-k', sessionId: 'sk' }], leaseCountOf: () => 1, labelOf: () => 'Kernel',
    passkeys, takeoverOf: () => false, forYou: { add: (pid, it) => { items.push(it); return 'fy-' + items.length; }, resolve() {} }, vaultUse: (entry, use, o) => { uses.push({ entry, use, o }); return { receipt: 'vr-00000000000' + uses.length }; } });
  const T = { profileId: 'bp-k', browserKey: 'bk-k', sessionId: 'sk' };
  const settled = async (c) => { const a = await c.answerPromise; await sleep(40); return a; }; // the page's answer, then the watch's end of the record
  try {
    await w.arm('bp-k');
    const reg = await w.passkeyRegister({ ...T, rpId: 'example.test', user: 'alice' });
    w.answerPasskey(reg.proposal.id, { choice: 'once', shown: reg.proposal.shown });
    const c1 = k.triggerWebAuthn({ op: 'create', origin: 'https://example.test', user: { id: Buffer.from('u-k').toString('base64url'), name: 'alice', displayName: 'Alice' } });
    const a1 = await settled(c1);
    const row = () => PSx.profileOf(passkeys.read(), 'bp-k').rows[0];
    const r0 = row();
    const pub = r0 ? WA.publicKeyOf({ crypto, privateKeyPkcs8: passkeys.cipher.open(r0.keySealed) }) : null;
    const att = a1.create ? Buffer.from(a1.create.attestationObject, 'base64url') : Buffer.alloc(0);
    out.K1 = !!(a1.outcome === 'completed' && r0 && r0.signCount === 0 && (fs.statSync(file).mode & 0o777) === 0o600 && (fs.statSync(keyFile).mode & 0o777) === 0o600 && pub && att.includes(pub.publicKeyCose) && !fs.readFileSync(file, 'utf8').includes(passkeys.cipher.open(r0.keySealed)));
    w.passkeyPolicy('bp-k', r0 ? r0.credentialId.slice(0, 8) : 'none', 'yes');
    const c2 = k.triggerWebAuthn({ op: 'get', origin: 'https://example.test' });
    const a2 = await settled(c2);
    const ad2 = a2.get ? Buffer.from(a2.get.authenticatorData, 'base64url') : Buffer.alloc(37);
    out.K2sig = !!(a2.outcome === 'completed' && pub && crypto.verify('sha256', Buffer.concat([ad2, Buffer.from(c2.request.clientDataHash, 'base64url')]), pub.publicKey, Buffer.from(a2.get.signature, 'base64url')));
    out.K2uv = (ad2[32] & 0x05) === 0x01; // UP, no UV — an automatic release
    const c3 = k.triggerWebAuthn({ op: 'get', origin: 'https://example.test' });
    const a3 = await settled(c3);
    const n2 = ad2.readUInt32BE(33), n3 = a3.get ? Buffer.from(a3.get.authenticatorData, 'base64url').readUInt32BE(33) : -1;
    out.K3 = n2 >= 1 && n3 > n2 && row().signCount === n3;
    out.counts = [n2, n3, row() && row().signCount];
    const before = uses.length;
    const c4 = k.triggerWebAuthn({ op: 'get', origin: 'https://example.test', clientOrigin: 'https://evil.test' });
    const a4 = await settled(c4);
    out.K4 = a4.outcome === 'cancelled' && a4.error === 'NotAllowedError' && uses.length === before && !k.webauthnAnswers().some((x) => x.requestId === c4.request.requestId && x.get);
    w.passkeyPolicy('bp-k', r0 ? r0.credentialId.slice(0, 8) : 'none', 'ask');
    const c5 = k.triggerWebAuthn({ op: 'get', origin: 'https://example.test' });
    await until(() => w.passkeyIn('bp-k', null).state === 'passkey_ask', 2000);
    const cn = await w.cancelPasskey(T);
    const a5 = await c5.answerPromise;
    out.K5 = cn.ok && cn.n === 1 && a5.outcome === 'cancelled' && a5.error === 'NotAllowedError' && /NotAllowedError/.test(cn.text);
    out.uses = uses.map((u) => u.o.purpose);
  } finally { w.shutdown(); await k.close(); }
  return out;
}
{
  const Dk = require('../src/server/browser-dialogs.js');
  const K = await kernelLegs(Dk, 'real');
  ok(verdictOf(K.K1), 'K1 the kernel road: register (the owner\'s one-use grant) ⇒ the key made on the server, sealed in the store FILE (0600, key file 0600), the attestation names its public half — no plaintext in the file', K);
  ok(verdictOf(K.K2sig), 'K2 the fake kernel\'s triggerWebAuthn ⇒ our get.signature VERIFIES against the SEALED key\'s public half (opened from the file through the key file)', K);
  ok(verdictOf(K.K2uv), 'K2 … UP without UV: a policy-yes release is automatic — never the owner\'s verification', K);
  ok(verdictOf(K.K3), `K3 the next sign-in ⇒ the count strictly increases and the file holds it (${JSON.stringify(K.counts)})`, K);
  ok(verdictOf(K.K4), 'K4 a clientDataJSON naming another origin ⇒ refused webauthn_rp_mismatch, the page told NotAllowedError, nothing signed (VibeSpace re-checks — never trusts the kernel)', K);
  ok(verdictOf(K.K5), 'K5 `passkey cancel` ⇒ VibeSpace.cancelSurface: the stub\'s promise lands `cancelled`, the page sees NotAllowedError', K);
  ok(gateOf(K.uses) && K.uses.length === 3 && verdictOf(/register a passkey on example\.test/.test(K.uses[0])), 'the use law: the new key + two signatures = three uses through the vault\'s writer (purposes only)', K.uses);
  // THE THREE CONTROLS — mutant copies of the watch, each RED on its own leg
  const MUTK = mutantCopies('bpasskey-kernel', REPO);
  const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  const control = async (name, from, to, red) => {
    if (!dsrc.includes(from)) return ok(false, `CONTROL ${name}: the anchor moved`, from);
    const Km = await kernelLegs(MUTK.load('src/server/browser-dialogs.js', editAnchor(dsrc, from, to, "src/server/browser-dialogs.js"), name.replace(/\W+/g, '-')), name.replace(/\W+/g, '-'));
    return ok(verdictOf(red(Km)), `CONTROL ${name} ⇒ its leg is RED`, Km);
  };
  await control('uv always true', 'const f = PS.kernelFlags(v, { kind: rec.kind, answer: rec.answer || null, takeover: rec.by === \'human\', userVerification: q.userVerification });', 'const f = { ...PS.kernelFlags(v, { kind: rec.kind, answer: rec.answer || null, takeover: rec.by === \'human\', userVerification: q.userVerification }), uv: true };', (Km) => Km.K2sig && !Km.K2uv);
  await control('signCount not advanced', 'const used = PS.reconcile(PS.bumpSignCount(row).row, 0, now());', 'const used = PS.reconcile(row, 0, now());', (Km) => Km.K2sig && !Km.K3);
  await control('rpId not re-checked', "const pre = WA().requestVerdict({ crypto, req: q, rpMatches: PS.rpMatches });", 'const pre = null;', (Km) => Km.K2sig && !Km.K4);
}

const REAL_AB = (() => { try { return Ff.binaryResolver('agent-browser', BASE_ENV)(); } catch { return null; } })();
let ver = null; try { ver = REAL_AB ? execFileSync(REAL_AB, ['--version'], { encoding: 'utf8', timeout: 8000, env: driverEnv(BASE_ENV, { roots: [ROOT], home: path.join(ROOT, 'probe-home') }) }).trim() : null; } catch { }
// B-1279 (主开发 r8939 (7)): THE END SAYS WHAT STOOD — every kind the run starts held by a fact the run holds (its own Chromes by their
// handles, each driver daemon by the driver's own word or the keeper's record); at the end the driver is asked where a daemon's own socket
// stands under the run, what is held is ended by identity, and the verdict is printed and judged (a run that named nothing while a real
// driver ran is red)
let endDone = null;
const holdWorlds = () => { for (const tag of ['lane', 'ctl']) { const d = path.join(ROOT, tag, 'data'); if (fs.existsSync(d)) holdBrowserRecords(held, ROOT, [d]); } };   // each world's keeper record
const theEnd = (before = () => { }) => {
  if (endDone) return endDone;
  try { before(); } catch (e) { console.error(`  the end's last read: ${e && e.message}`); }
  try { holdSocketDaemons(held, { bin: REAL_AB, env: BASE_ENV, roots: [ROOT].filter((r) => r && fs.existsSync(r)) }); } catch (e) { console.error(`  the end's ask by socket: ${e && e.message}`); }
  let ended = { signalled: [], hard: [] }; try { ended = endHeld(held); } catch (e) { console.error(`  the held end: ${e && e.message}`); }
  endDone = { ended, v: verdict(held) };
  return endDone;
};
const sayEnd = (E) => {
  console.log(`the end: ${E.ended.signalled.length} process(es) the run held ended by pid + start time (${E.ended.hard.length} by the hard signal) — ${E.v.line}`);
  const vj = verdictJudged(E.v, { ranDriver: !!REAL_AB && !!ver });
  if (vj.judged) ok(vj.pass, vj.text, E.v.standing.map((x) => `${x.pid} (${x.kind}, from ${x.from})`)); else console.log(vj.text);
};
// THE GATE (主开发 r2876): the driver is judged against THE TREE's declared row (src/browser-verbs.js AGENT_BROWSER_CLI — package.json's
// install line and floor and the image's install are pinned to it by test-browser-cli-pin), never a version typed here: a driver older
// than the floor is the named skip. Until r2876 this line asked for EXACTLY 0.38.1, so with the declared 0.38.2 every leg below skipped on
// every machine. What those legs say was MEASURED on 0.38.1 (the passkey dialog drawn inside the browser window; the display the daemon
// starts) — the words stay as measured; they now run on the declared driver, and the box row's reading is their first on it
if (!ver || !abAtLeast(ver, AB_ROW.floor)) { skip(`${DRIVER.skip} test-browser-passkey-chrome: no real agent-browser at the tree's declared floor ${AB_ROW.floor} or newer resolves past the shim (the tree declares ${AB_ROW.table}; ${REAL_AB || 'none'}: ${ver || 'no version'})`); done(); }
console.log(`— the real driver: ${ver} (the tree declares ${AB_ROW.table}, floor ${AB_ROW.floor}; the legs below were MEASURED on 0.38.1)`);
const XVFB = String(BASE_ENV.PATH || '').split(':').map((d) => path.join(d, 'Xvfb')).find((p) => { try { return fs.statSync(p).isFile(); } catch { return false; } });
if (!XVFB) { skip('test-browser-passkey-chrome: no Xvfb on the PATH — the hidden-window rung (where Chrome\'s own passkey window opens) needs one'); done(); }
console.log(`agent-browser: ${REAL_AB} (${ver}); Xvfb: ${XVFB}`);

// ── the pages (loopback, served as localhost): every outcome is written into the DOM AND reported here with its time ──
const LOG = [];
const last = (t, k, after = 0) => [...LOG].reverse().find((x) => x.t === t && x.k === k && x.at >= after) || null;
const CALL = "navigator.credentials.get({publicKey:{challenge:new Uint8Array(32),rpId:'localhost',timeout:60000,userVerification:'preferred'}})";
const PAGE = (tag) => `<!doctype html><title>PK ${tag}</title><button id=go onclick="pk()">passkey</button><button id=pw onclick="pw()">password</button><button id=n onclick="rep('n',++window.__n)">next</button><div id=out>-</div><div id=cnt>0</div>
<script>window.__n=0;function rep(k,v){document.getElementById(k==='n'?'cnt':'out').textContent=String(v);fetch('/r?t=${tag}&k='+k+'&v='+encodeURIComponent(v)).catch(function(){});}
function pk(){rep('pk','started');${CALL}.then(function(){rep('pk','ok');},function(e){rep('pk',(e&&e.name)||'Error');});}
function pw(){navigator.credentials.get({password:true}).then(function(c){rep('pw','ok:'+(c===null?'null':typeof c));},function(e){rep('pw',(e&&e.name)||'Error');});}</script>`;
const EARLY = (tag) => `<!doctype html><title>PK ${tag}</title><script>${CALL}.then(function(){fetch('/r?t=${tag}&k=pk&v=ok');},function(e){fetch('/r?t=${tag}&k=pk&v='+((e&&e.name)||'Error'));});</script><div id=out>${tag}</div>`;
// B-23e3 SHAPE A (主开发 r9955): a same-origin popup that asks at a PLACED moment after its first script (0 = in it), aborts its own ask
// 1.5 s later (Chrome's own bound is minutes) and closes itself; the opener is a page of the same origin
const POPPER = '<!doctype html><title>PK popper</title><div id=out>popper</div>';
const LATE = (tag, ms, go = false) => `<!doctype html><title>PK ${tag}</title><script>var ac=new AbortController();function ask(){setTimeout(function(){ac.abort();},1500);fetch('/r?t=${tag}&k=asked&v='+Date.now());navigator.credentials.get({publicKey:{challenge:new Uint8Array(32),rpId:'localhost',timeout:60000,userVerification:'preferred'},signal:ac.signal}).then(function(){fetch('/r?t=${tag}&k=pk&v=ok');},function(e){fetch('/r?t=${tag}&k=pk&v='+((e&&e.name)||'Error'));}).then(function(){setTimeout(function(){window.close();},50);});}${go ? 'var gt=setInterval(function(){if(window.__vsGo){clearInterval(gt);ask();}},20);' : ms === 0 ? 'ask();' : `setTimeout(ask,${ms});`}</script><div id=out>${tag}</div>`;
const RACE_HOLD = { on: false, wait: [], held: 0 };   // B-23e3 THE RACE (r10785): the race popup's page, held until the leg releases it
const pages = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://localhost');
  if (u.pathname === '/r') { LOG.push({ at: Date.now(), t: u.searchParams.get('t'), k: u.searchParams.get('k'), v: u.searchParams.get('v') }); res.writeHead(204); return res.end(); }
  res.setHeader('content-type', 'text/html; charset=utf-8');
  if (u.pathname.startsWith('/early')) return res.end(EARLY(u.pathname.slice(1)));
  if (u.pathname === '/popper') return res.end(POPPER);   // B-23e3 shape A
  if (u.pathname === '/late') { const go = u.searchParams.get('ms') === 'go', ms = Math.max(0, Math.min(2000, Number(u.searchParams.get('ms')) || 0)), tag = String(u.searchParams.get('tag') || 'late').replace(/[^\w-]/g, ''); if (tag === 'race' && RACE_HOLD.on) { RACE_HOLD.held++; RACE_HOLD.wait.push(() => res.end(LATE(tag, ms, go))); return; } return res.end(LATE(tag, ms, go)); }   // r10006 (R3): ms=go asks only when the leg says so
  return res.end(PAGE(u.pathname.slice(1) || 'pk'));
});
const PORT = await freePort(); await new Promise((r) => pages.listen(PORT, '127.0.0.1', r));
const U = (p) => `http://localhost:${PORT}${p}`;

// ── the hook's own reports (start / end + outcome), as the watch parses them: the shared PURE module, observed ──
const SEEN = [];
const realApply = PK.applyEvent;
// (r4456, the flake census: the leg's own record of an `end` can be HELD — the placed red of control 1 below; the product applies it at once)
const SEEN_HOLD = { end: null, held: [] };
// (r4579: `PK_MUT.fn` — a COPY of the product's apply put in its place for one red, below; the real one otherwise)
const PK_MUT = { fn: null };
PK.applyEvent = (recs, ev, o) => { const s = { at: Date.now(), ...ev, tab: o && o.tab, ctx: o && o.ctx };   // r10785: its tab and context (the race's count per event)
   if (SEEN_HOLD.end && ev && ev.ev === 'end') SEEN_HOLD.held.push(s); else SEEN.push(s); return (PK_MUT.fn || realApply)(recs, ev, o); };
// THE PRODUCT's OWN VERDICT OF AN END (r4579, the round's must): passkeyChanged (src/server/browser-dialogs.js) emits the verdict at
// every start and every APPLIED end — a ceremony's start says «pending», its end once applied says «none». «Never passkey_open» is read
// only after that «none» (the code is said from a timer, ~3 s after the start, and only while the record is still pending)
const endedByProduct = (evs) => { const i = evs.findIndex((e) => e.state === 'pending'); return i >= 0 && evs.slice(i + 1).some((e) => e.state === 'none'); };
const FY = { adds: [], resolves: [] };
const forYou = { add: (pid, item) => { const id = 'fy-' + (FY.adds.length + 1); FY.adds.push({ at: Date.now(), pid, item, id }); return id; }, resolve: (id) => { FY.resolves.push({ at: Date.now(), id }); } };

const MUT = mutantCopies('bpasskey-chrome', REPO);
async function world(tag, { Dmod = D } = {}) {
  const W = path.join(ROOT, tag);
  const KH = path.join(W, 'h'), KXD = path.join(W, 'x');
  for (const d of [path.join(KH, '.agent-browser'), KXD]) fs.mkdirSync(d, { recursive: true, mode: 0o700 });
  fs.writeFileSync(path.join(KH, '.agent-browser', 'config.json'), JSON.stringify({ args: driverArgs() }), { mode: 0o600 });   // B-8695: the driver's own Chrome resolves no name off the box (scratch.mjs DRIVER_NAMES; the product carries a person's config `args`)
  handOn(KH, HANDED);
  const kenv = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD };
  const KEY = tag === 'ctl' ? 'bk-0000c7a1' : 'bk-0000d7a1';
  const live = new Set([KEY]);
  const kk = Kk.create({ ...socketPlaces(), daemonTable: heldTable(held), dataDir: path.join(W, 'data'), homeDir: KH, env: () => kenv, serverSetting: (k) => (k === 'browser.headed' ? true : undefined), liveKeys: () => live, runtime: Ff.createBrowserRuntime({ env: kenv }), facts: Ff.createBrowserFacts({ env: kenv }), log: { log() { }, warn() { }, error() { } }, install: false, tickMs: 3600e3 });
  const prof = kk.createProfile({ label: 'Mail ' + tag }, { owner: { kind: 'instance', id: null } });
  const TOKEN = 'vsst_bpasskey_' + tag;
  const sessions = new Map([['sess-' + tag, { agentToken: TOKEN, _browserKey: KEY, _browserVariant: 'D', _browserEnv: null, name: 'Chat ' + tag, cwd: W }]]);
  const events = [];
  const coverLog = [];   // B-1279 (主开发 r9008): the press guard's own line for each read (row B-8b15: its state and its time), kept for the telling leg
  const journal = [];   // 主开发 r10837 (A): the watch's own journal lines (its warn), kept — a scene that does not form says what the watch said
  const dialogs = Dmod.create({ keeper: kk, log: { warn: (m) => { if (journal.length < 200) journal.push({ at: Date.now(), m: String(m).slice(0, 2000) }); }, log: (m) => { if (/^\[browser-cover\]/.test(String(m))) coverLog.push({ at: Date.now(), m: String(m).slice(0, 300) }); } }, leaseCountOf: () => 1, holdersOf: () => [], forYou, labelOf: () => 'Mail ' + tag });
  dialogs.onChange((e) => { if (e.kind === 'passkey') events.push({ at: Date.now(), state: e.state }); });
  kk.setStuckSource((bk) => dialogs.stuckForKey(bk));
  const R = require('../src/routes/browser.js');
  R.setup({ keeper: kk, activeSessions: sessions, dialogs, tasksForSession: () => [] });
  const app = express(); app.use(express.json()); app.use(R.router);
  const srv = http.createServer(app); const port = await freePort(); await new Promise((r) => srv.listen(port, '127.0.0.1', r));
  await kk.attach({ profileId: prof.id, browserKey: KEY, sessionId: 'sess-' + tag, by: 'user' });
  const PASSWD = path.join(W, 'passwd.cjs'); fs.writeFileSync(PASSWD, `const os = require('os'); const real = os.userInfo; os.userInfo = (o) => ({ ...real(o), homedir: ${JSON.stringify(KH)} });\n`);
  const env = { ...BASE_ENV, HOME: KH, XDG_RUNTIME_DIR: KXD, VIBESPACE_API: `http://127.0.0.1:${port}`, VIBESPACE_SESSION_TOKEN: TOKEN, VIBESPACE_SESSION_CWD: W };
  const cli = (args, { timeoutMs = 90000 } = {}) => new Promise((resolve) => {
    const t0 = Date.now(); const c = spawn(process.execPath, ['--require', PASSWD, path.join(REPO, 'data/bin/vibespace-browser'), ...args], { env, cwd: W });
    let out = '', err = ''; c.stdout.on('data', (d) => { out += d; }); c.stderr.on('data', (d) => { err += d; });
    const t = setTimeout(() => c.kill('SIGKILL'), timeoutMs);
    c.on('exit', (code) => { clearTimeout(t); resolve({ code, out, err, at: t0, ms: Date.now() - t0, exitAt: Date.now() }); });
  });
  const cdpHttp = () => String(kk.browserOf(prof.id).cdpUrl || '').replace(/^ws/, 'http').replace(/\/devtools\/browser\/.*$/, '');
  const jsonList = () => new Promise((resolve) => http.get(cdpHttp() + '/json/list', (res) => { let b = ''; res.on('data', (c) => { b += c; }); res.on('end', () => { try { resolve(JSON.parse(b)); } catch { resolve([]); } }); }).on('error', () => resolve([])));
  // the browser process this world launched (never a renderer; by its executable — Chrome rewrites its own cmdline): argv + env —
  // B-1279 (主开发 r8061): the one the keeper RECORDED for this profile (its record's browser, else the daemon's own child: the product's
  // browserOfDaemon), still that process; never a listing of /proc. Its environment is a process the run shows as its own
  const chrome = () => {
    const rec = kk.browserOf(prof.id) || {};
    const b = (rec.browser && Number.isInteger(rec.browser.pid) ? rec.browser : null) || (Number.isInteger(rec.pid) && rec.pid > 1 ? Ff.browserOfDaemon(rec.pid) : null);
    const now = b && b.pid > 1 ? idOf(b.pid) : null;
    if (!now || (b.starttime != null && String(now.starttime) !== String(b.starttime))) return null;
    try {
      if (!['chrome', 'chromium', 'chromium-browser'].includes(path.basename(fs.readlinkSync(`/proc/${b.pid}/exe`)))) return null;
      const argv = fs.readFileSync(`/proc/${b.pid}/cmdline`, 'utf8').split('\0'); if (argv.join(' ').includes('--type=')) return null;
      const e = Object.fromEntries(fs.readFileSync(`/proc/${b.pid}/environ`, 'utf8').split('\0').filter((l) => l.includes('=')).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]));
      if (e.HOME !== KH && !argv.some((a) => a.includes(W))) return null;
      return { pid: b.pid, argv, env: e };
    } catch { return null; }
  };
  // B-1279 (主开发 r8939 (7)): the keeper's record read while its browser lives, the keeper's own stop of each profile (bounded, said) before
  // its close, the record read again — kk.shutdown() alone ends timers only (the browsers survive it)
  const close = async () => {
    try { holdBrowserRecords(held, ROOT, [path.join(W, 'data')]); } catch (e) { console.error(`  keeper-record-ends: ${e && e.message}`); }
    WHO.look(held);
    try { for (const p of kk.list().profiles) await boundedStop(kk.stop(p.id), `the keeper's stop of ${p.id}`); } catch (e) { console.error(`  the keeper's stop: ${e && e.message}`); }
    try { holdBrowserRecords(held, ROOT, [path.join(W, 'data')]); } catch { /* read once more */ }
    dialogs.shutdown(); kk.shutdown(); await new Promise((r) => srv.close(() => r()));
  };
  // 主开发 r9176 (c): a leg may hand the world's routes (and the keeper's stuck source) a dialogs of its own, then this one back
  const swapDialogs = (d) => { kk.setStuckSource((bk) => d.stuckForKey(bk)); R.setup({ keeper: kk, activeSessions: sessions, dialogs: d, tasksForSession: () => [] }); };
  return { tag, kk, prof, KEY, cli, dialogs, swapDialogs, events, coverLog, journal, jsonList, chrome, close };
}
/** 主开发 r9176 (c): THE PRODUCT's OWN PAIRING on a world's tab — the world's dialogs wires no passkey store, so its watch pairs nothing
 *  and the door (src/server/browser-dialogs.js tabLetGo) has nothing to bring back. Here a dialogs of the leg's own wires a passkey FILE
 *  store (src/server/browser-passkey-file.js, in the run's own folder) holding ONE stored passkey for localhost (policy yes, agents on);
 *  the world's dialogs disarmed, its routes and stuck source swapped to this one (lane bl-vault's r9029 shape), its watch armed: it
 *  pairs the tab's EMPTY authenticator at the attach, as production does. Its journal lines naming a passkey or an authenticator are
 *  kept (the door's «paired again» among them). → { planted, paired, tab, known, storedCount, journal, done } */
async function productPairing(w, tgt, cdp = null) {
  const PSx = require('../src/browser-passkey-store.js');
  const dir = fs.mkdtempSync(path.join(ROOT, 'pk-r9176-'));
  const store = require('../src/server/browser-passkey-file.js').passkeyFileStore({ dataDir: dir });
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const credId = Buffer.from('vs-passkey-stored').toString('base64url');
  const sealed = PSx.seal(store.cipher, privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64'));
  const planted = typeof sealed === 'string';
  if (planted) store.write(PSx.normalizeStore({ v: 1, profiles: { [w.prof.id]: { agentsOff: false, rows: [{ credentialId: credId, rpId: 'localhost', userHandle: Buffer.from('vs-telling').toString('base64url'), userName: 'telling', displayName: 'Telling', keySealed: sealed, signCount: 0, createdBy: 'agent', createdAt: Date.now(), policy: 'yes' }] } } }));
  const journal = [];
  const keep = (m) => { const x = String(m); if (/^\[browser-cover\]/.test(x)) w.coverLog.push({ at: Date.now(), m: x.slice(0, 300) }); if (/passkey|authenticator/i.test(x)) journal.push({ at: Date.now(), m: x.slice(0, 300) }); };
  const d = D.create({ keeper: w.kk, passkeys: store, log: { warn: keep, log: keep, error: keep }, leaseCountOf: () => 1, holdersOf: () => [], forYou, labelOf: () => 'Mail ' + w.tag });
  d.onChange((e) => { if (e.kind === 'passkey') w.events.push({ at: Date.now(), state: e.state }); });
  w.dialogs.disarm(w.prof.id, 'r9176-leg');
  w.swapDialogs(d);
  await d.arm(w.prof.id);
  const watch = () => (d._watches ? d._watches.get(String(w.prof.id)) : null);
  const tab = () => { const W = watch(); return W && W.targets && tgt ? W.targets.get(tgt) : null; };
  const paired = await until(() => { const e = tab(); return e && e.sid && e.pk && e.pk.auth ? true : null; }, 15000);
  // 主开发 r9192 (a) — THE SCENE's FAULT, PLACED (row 2590): the page's document was hooked by the WORLD's watch, which wires no store,
  // so its hook was installed in PASS-THROUGH mode (src/browser-passkey.js installHook: cfg.hold false), and an arm over a LIVE document
  // only RE-ARMS the hook it finds (REARM_FN: a new key, never the mode). The page's request then went to Chrome at once and met the
  // product's EMPTY authenticator (NotAllowedError in ~16 ms), while the gate loaded the stored key after it. In the product ONE dialogs
  // wires the store from its start (src/server/mounts-plugins-wiring.js), so every document it hooks HOLDS. Here the page is loaded
  // AGAIN through the leg's own page socket, after this watch armed: the new document gets THIS watch's hook, in hold mode
  let reloaded = false;
  if (cdp) {
    await Promise.race([cdp.send('Page.reload', { ignoreCache: true }), sleep(5000)]);
    reloaded = !!(await until(async () => { const r = await Promise.race([cdp.send('Runtime.evaluate', { expression: "document.readyState === 'complete' && !!document.getElementById('go')", returnByValue: true }), sleep(2000).then(() => null)]); return r && r.result && r.result.result && r.result.result.value === true ? true : null; }, 10000));
    await until(() => { const e = tab(); return e && e.pk && e.pk.armed && e.pk.auth ? true : null; }, 8000);
  }
  const call = (method, params = {}, ms = 5000) => new Promise((resolve) => {   // the leg's watch's own socket and its session of the tab
    const W = watch(), e = tab();
    if (!W || !W.ws || W.ws.readyState !== 1 || !e || !e.sid) return resolve({ error: { message: 'no watch session on this tab' } });
    const id = ++W.id; const tm = setTimeout(() => { if (W.waiting.delete(id)) resolve({ late: ms }); }, ms);
    W.waiting.set(id, (m) => { clearTimeout(tm); resolve(m); });
    try { W.ws.send(JSON.stringify({ id, method, params, sessionId: e.sid })); } catch (err) { W.waiting.delete(id); clearTimeout(tm); resolve({ error: { message: String(err && err.message) } }); }
  });
  const known = async () => {
    const e = tab(), aid = e && e.pk ? e.pk.auth : null;
    if (!aid) return { answered: false, said: 'no authenticator of the product on the tab' };
    const g = await call('WebAuthn.getCredentials', { authenticatorId: aid });
    if (g && g.late) return { answered: false, said: `no answer in ${g.late} ms` };
    return g && g.result ? { answered: true, known: true, signCount: (g.result.credentials || []).map((c) => c.signCount) } : { answered: true, known: false, said: String((g && g.error && g.error.message) || '(an empty answer)').slice(0, 160) };
  };
  const storedCount = () => { try { const r = PSx.profileOf(store.read(), w.prof.id).rows.find((x) => x.credentialId === credId); return r ? r.signCount : null; } catch { return null; } };
  const done = async () => { try { d.disarm(w.prof.id, 'r9176-leg-end'); } catch { } try { d.shutdown(); } catch { } w.swapDialogs(w.dialogs); };
  return { planted, paired: !!paired, reloaded, tab, known, storedCount, journal, done };
}
/** The hidden window's X display: Chrome's environ is overwritten by its own title rewrite, so the display is read off
 *  the Xvfb its daemon started beside it (a sibling or an uncle of the browser process; 0.38.1 runs `Xvfb -displayfd`,
 *  so the number is the X socket that Xvfb listens on) + the `-auth` file it was given. */
const ppidOf = (pid) => { try { return Number(fs.readFileSync(`/proc/${pid}/stat`, 'utf8').replace(/^.*\)\s+\S+\s+/, '').split(' ')[0]) || 0; } catch { return 0; } };
function xDisplayOf(c) {
  if (!c) return null;
  const up = new Set(); for (let q = ppidOf(c.pid), i = 0; q > 1 && i < 3; q = ppidOf(q), i++) up.add(q);
  // B-1279 (主开发 r8061): a sibling or an uncle = a CHILD of one of the browser's own ancestors, read from that ancestor's own task
  // entries — never a listing of /proc
  const kin = new Set(); for (const q of up) { let ts = []; try { ts = fs.readdirSync(`/proc/${q}/task`); } catch { } for (const t of ts) { try { for (const k of fs.readFileSync(`/proc/${q}/task/${t}/children`, 'utf8').trim().split(/\s+/).filter(Boolean)) kin.add(k); } catch { } } }
  for (const d of kin) {
    try {
      if (path.basename(fs.readlinkSync(`/proc/${d}/exe`)) !== 'Xvfb' || !up.has(ppidOf(Number(d)))) continue;
      const argv = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8').split('\0');
      const inodes = new Set(fs.readdirSync(`/proc/${d}/fd`).map((f) => { try { return (fs.readlinkSync(`/proc/${d}/fd/${f}`).match(/^socket:\[(\d+)\]$/) || [])[1]; } catch { return null; } }).filter(Boolean));
      for (const l of fs.readFileSync('/proc/net/unix', 'utf8').split('\n')) { const f = l.trim().split(/\s+/); const m = inodes.has(f[6]) && /\/tmp\/\.X11-unix\/X(\d+)$/.exec(f[7] || ''); if (m) return { DISPLAY: ':' + m[1], ...(argv.includes('-auth') ? { XAUTHORITY: argv[argv.indexOf('-auth') + 1] } : {}), pid: Number(d) }; }
    } catch { }
  }
  return null;
}
/** The X display's visible top-level windows (xdotool — the Xvfb has no window manager, so no wmctrl). */
function xwins(x) {
  if (!x) return null;
  const xenv = { ...BASE_ENV, DISPLAY: x.DISPLAY, ...(x.XAUTHORITY ? { XAUTHORITY: x.XAUTHORITY } : {}) };
  let ids = [];
  try { ids = execFileSync('xdotool', ['search', '--onlyvisible', '--name', '.*'], { env: xenv, encoding: 'utf8', timeout: 5000 }).trim().split('\n').filter(Boolean); } catch (e) { if (e.status !== 1) return null; }
  return ids.map((id) => { let n = ''; try { n = execFileSync('xdotool', ['getwindowname', id], { env: xenv, encoding: 'utf8', timeout: 3000 }).trim(); } catch { } return n; });
}
/** Every window in the tree (mapped or not): id → its xwininfo line; and the root's pixels into a PNG (the record). */
function xtree(x) {
  if (!x) return null;
  const xenv = { ...BASE_ENV, DISPLAY: x.DISPLAY, ...(x.XAUTHORITY ? { XAUTHORITY: x.XAUTHORITY } : {}) };
  try { return new Map(execFileSync('xwininfo', ['-root', '-tree'], { env: xenv, encoding: 'utf8', timeout: 5000 }).split('\n').map((l) => l.trim()).filter((l) => /^0x[0-9a-f]+ /.test(l)).map((l) => [l.split(' ')[0], l])); } catch { return null; }
}
function xshot(x, file) { try { execFileSync('import', ['-window', 'root', file], { env: { ...BASE_ENV, DISPLAY: x.DISPLAY, ...(x.XAUTHORITY ? { XAUTHORITY: x.XAUTHORITY } : {}) }, timeout: 10000 }); return file; } catch { return null; } }
const SHOTS = process.env.PK_SHOTS || '';
/** MEASURED (this lane, 2026-10-05): 0.38.1's Chrome draws its passkey dialog TAB-MODAL — inside the browser window's own
 *  X window, no new X window (the tree is the same before / during / after) — with a grey scrim over the page. The
 *  measure is therefore the display's pixels: the mean grey of a page-body patch beside the dialog (white page: 255;
 *  under the scrim: ~102). The root shot lands in PK_SHOTS when set (the record), else in the scratch root. */
function scrimOf(x, tag) {
  const f = xshot(x, path.join(SHOTS || ROOT, tag + '.png'));
  try { return f ? Number(execFileSync('convert', [f, '-crop', '200x300+60+300', '-colorspace', 'Gray', '-format', '%[fx:round(mean*255)]', 'info:'], { encoding: 'utf8', timeout: 10000 }).trim()) : null; } catch { return null; }
}
const newIn = (a, b) => (a && b ? [...b].filter(([id]) => !a.has(id)).map(([, l]) => l) : null);
/** A CDP client on one page target (node's own WebSocket). */
async function cdpPage(w, re) {
  const t = (await w.jsonList()).find((x) => x.type === 'page' && re.test(x.url));
  if (!t) return null;
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  return { id: t.id, send: (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }), close: () => ws.close() };   // id: its target (r10036: the kept line is matched to it)
}
// B-1279 (主开发 r9011): a session of the leg's OWN on a NEW browser socket, the tab attached flat — the form of the press guard's short
// session (row B-8b15) and of the vault fill's (both open their own browser socket and attach the tab flat). Every ask bounded. → null | session
async function flatSession(w, targetId) {
  const url = String((w.kk.browserOf(w.prof.id) || {}).cdpUrl || '');
  if (!/^wss?:\/\//.test(url) || !targetId) return null;
  const ws = new WebSocket(url);
  const opened = await Promise.race([new Promise((r) => { ws.onopen = () => r(true); ws.onerror = () => r(false); }), sleep(5000).then(() => false)]);
  if (!opened) { try { ws.close(); } catch { } return null; }
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { let d = null; try { d = JSON.parse(String(m.data)); } catch { return; } if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const raw = (method, params = {}, sessionId = null, ms = 5000) => Promise.race([new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); }), sleep(ms).then(() => ({ late: ms }))]);
  const a = await raw('Target.attachToTarget', { targetId, flatten: true });
  const sid = a && a.result && a.result.sessionId;
  if (!sid) { try { ws.close(); } catch { } return null; }
  return { send: (m, p = {}, ms) => raw(m, p, sid, ms), detach: () => raw('Target.detachFromTarget', { sessionId: sid }), close: () => { try { ws.close(); } catch { } } };
}
// B-1279 (主开发 r9032): a session of the leg's OWN on a new browser socket, attached flat to the first target `pick` names (asked every
// 100 ms within `ms`: an iframe's own target appears once it loads). → { ok, send, detach, close } | { ok: false, why, close }
async function frameSession(w, pick, ms = 5000) {
  const url = String((w.kk.browserOf(w.prof.id) || {}).cdpUrl || '');
  if (!/^wss?:\/\//.test(url)) return { ok: false, why: 'no browser endpoint', close: () => { } };
  const ws = new WebSocket(url);
  const close = () => { try { ws.close(); } catch { } };
  const opened = await Promise.race([new Promise((r) => { ws.onopen = () => r(true); ws.onerror = () => r(false); }), sleep(5000).then(() => false)]);
  if (!opened) { close(); return { ok: false, why: 'the browser socket did not open', close }; }
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { let d = null; try { d = JSON.parse(String(m.data)); } catch { return; } if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const raw = (method, params = {}, sessionId = null, ms2 = 5000) => Promise.race([new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); }), sleep(ms2).then(() => ({ late: ms2 }))]);
  let tg = null; const t0 = Date.now();
  while (!tg && Date.now() - t0 < ms) { const g = await raw('Target.getTargets'); tg = ((g && g.result && g.result.targetInfos) || []).find(pick) || null; if (!tg) await sleep(100); }
  if (!tg) { close(); return { ok: false, why: `no such target within ${ms} ms (an iframe of another origin is its own target only under site isolation)`, close }; }
  const a = await raw('Target.attachToTarget', { targetId: tg.targetId, flatten: true });
  const sid = a && a.result && a.result.sessionId;
  if (!sid) { close(); return { ok: false, why: 'the attach was answered with no session', close }; }
  return { ok: true, send: (m, p = {}, ms2) => raw(m, p, sid, ms2), detach: () => raw('Target.detachFromTarget', { sessionId: sid }), close };
}
/** B-1279 (主开发 r9032): a socket of the leg's own to a page endpoint, ONE read on it, then closed. → { opened, read, why? } */
async function pageSocketRead(url, method) {
  const ws = new WebSocket(url);
  const close = () => { try { ws.close(); } catch { } };
  const opened = await Promise.race([new Promise((r) => { ws.onopen = () => r(true); ws.onerror = () => r(false); }), sleep(5000).then(() => false)]);
  if (!opened) { close(); return { opened: false, read: false, why: 'the page socket did not open' }; }
  const got = await Promise.race([new Promise((r) => { ws.onmessage = (m) => { let d = null; try { d = JSON.parse(String(m.data)); } catch { return; } if (d.id === 1) r(d); }; ws.send(JSON.stringify({ id: 1, method, params: {} })); }), sleep(5000).then(() => ({ late: 5000 }))]);
  close();
  return { opened: true, read: !!(got && got.result) };
}
const HEAD = 'This page is waiting for a passkey (localhost) and nothing in VibeSpace answers it'; // lane passkey-store-core: §2.4's words (no store wired here ⇒ nothing answers it)
const starts = (after) => SEEN.filter((x) => x.ev === 'start' && x.at >= after);
// 主开发 r10081 (d): THE JUDGED ASK, BY ORDER — a same-origin popup opened from `pop` asks ONLY once the HUB's own state says THIS arm's
// reporter stands on that popup's CURRENT document (W.dialogs._reporterOn: in this process only, read through the watch this suite
// made); a step that does not come is said NOT FORMED with what it waited for. `goAnyway` (the reds'): the ask is sent after the wait
async function judgedAsk(W, pop, { goAnyway = false } = {}) {
  const t0 = Date.now();
  await pop.send('Runtime.evaluate', { expression: `window.open('/late?ms=go&tag=judged', '_blank'), 'opened'`, userGesture: true });
  let jp = null; for (let i = 0; i < 50 && !jp; i++) { jp = await cdpPage(W, /\/late\?ms=go&tag=judged/); if (!jp) await sleep(200); }
  const stands = jp ? await until(() => (W.dialogs._reporterOn(W.prof.id, jp.id) === true ? true : null), 10000) : null;
  const notFormed = !jp ? 'no judged popup page (/late?ms=go) within 10 s' : !stands ? `the hub never said this arm's reporter stands on its tab ${String(jp.id).slice(0, 12)}'s current document within 10 s` : null;
  if (notFormed && !goAnyway) say(`SHAPE A judged: NOT FORMED — ${notFormed}`);
  const go = !!jp && (!!stands || goAnyway);
  if (go) await jp.send('Runtime.evaluate', { expression: 'window.__vsGo = 1, true' });
  const end = go ? await until(() => last('judged', 'pk', t0), 8000) : null;
  const asked = last('judged', 'asked', t0);
  const st = starts(t0).filter((x) => x.rpId === 'localhost' && (!end || x.at <= end.at + 50));
  if (jp) jp.close();
  await sleep(300);   // the popup closes itself after its end
  return { notFormed, stands: !!stands, go, asked: !!asked, starts: st.length, end: end ? end.v : null };
}
// 主开发 r9192 (c): the hook's OWN report of a ceremony — a HELD one's start carries the request's fields (uv, origin; src/browser-passkey.js
// fields()), a pass-through one's does not — and its end's outcome and name (Chrome's NotAllowedError is its catch-all)
const hookOf = (after) => {
  const st = SEEN.find((x) => x.ev === 'start' && x.at >= after) || null, en = SEEN.find((x) => x.ev === 'end' && x.at >= after) || null;
  return { held: st ? ('uv' in st || 'origin' in st) : null, start: st ? { kind: st.kind, rpId: st.rpId, uv: st.uv, origin: st.origin, at: st.at } : null, end: en ? { outcome: en.outcome, name: en.name, ms: st ? en.at - st.at : null } : null };
};

try {
  let w = null;
  try { w = await world('lane'); } catch (e) { skip(`the keeper could not launch a browser here: ${e && e.message}`); }
  if (w) {
    const ch = w.chrome();
    const c = xDisplayOf(ch);
    const headless = !ch || ch.argv.join(' ').includes('--headless');
    ok(gateOf(ch) && !headless && gateOf(c) && verdictOf(/^:\d+$/.test(c.DISPLAY)), `the browser is on the HIDDEN-WINDOW rung: a windowed Chrome on its daemon's own Xvfb (DISPLAY=${c && c.DISPLAY}, never the owner's)`, ch && ch.argv.join(' ').slice(0, 300));
    let r = await w.cli(['open', U('/pk')]);
    ok(r.code === 0, 'the agent opened the local passkey page', r);
    const before = xwins(c), treeB = xtree(c);
    say(`the Xvfb's windows before: ${JSON.stringify(before)} (${treeB && treeB.size} in the tree)`);
    const gB = scrimOf(c, 'before');
    // (a) the ceremony starts
    const t0 = Date.now();
    r = await w.cli(['click', '#go']);
    const st = await until(() => starts(t0)[0], 5000);
    ok(r.code === 0 && gateOf(st) && st.kind === 'get' && st.rpId === 'localhost', `(a) the agent's click starts navigator.credentials.get ⇒ the watch hears \`start\` (rpId localhost) ${st ? st.at - t0 : '?'} ms after the click — the binding works after the hook's \`delete\``, { r, SEEN });
    const s0 = st ? st.at : t0;
    // a verb issued before 3 s and still running at 3 s (`wait 10000` — an ACTING verb) is woken at 3 s by passkey_open;
    // a click meanwhile ACTS (measured: Chrome's own passkey window does not stop CDP input to the page)
    r = await w.cli(['click', '#n']);
    const n0 = await until(() => last('pk', 'n', s0), 2000);
    say(`a click before 3 s (the ceremony pending): exit ${r.code} in ${r.ms} ms, the page counted ${n0 && n0.v}`);
    const inflight = w.cli(['wait', '10000']);
    await until(() => Date.now() - s0 > 3600, 5000);
    const during = xwins(c), treeD = xtree(c);
    say(`the Xvfb's windows during: ${JSON.stringify(during)}; NEW in the tree: ${JSON.stringify(newIn(treeB, treeD))}`);
    const gD = scrimOf(c, 'during');
    ok(gB > 240 && gD < 160 && gateOf(during) && gateOf(before) && during.length === before.length, `(b) Chrome's OWN passkey dialog is up on the hidden display — tab-modal (${before && before.length} → ${during && during.length} X windows), the page under its scrim (grey ${gB} → ${gD})`, { before, during, gB, gD });
    const fl = await inflight;
    say(`the verb in flight (issued ${fl.at - s0} ms after start): exit ${fl.code} after ${fl.ms} ms; ${(fl.out + fl.err).replace(/\s+/g, ' ').slice(0, 160)}`);
    ok(fl.code !== 0 && gateOf(/passkey_open/.test(fl.out + fl.err)) && fl.exitAt - s0 >= 2900 && fl.exitAt - s0 < 4500, `(a) the verb in flight (\`wait 10000\`) is WOKEN at 3 s with [passkey_open] (${fl.exitAt - s0} ms after start)`, fl);
    r = await w.cli(['click', '#n']);
    ok(r.code !== 0 && gateOf((r.out + r.err).includes(HEAD)) && gateOf(/passkey_open/.test(r.out + r.err)) && r.ms < 5000, `(a) the next \`click\` answers THE SENTENCE with [passkey_open] (${r.ms} ms) instead of acting`, r);
    const stuck = w.dialogs.stuckForKey(w.KEY);
    const words = stuck && stuck.state === 'passkey' ? PK.passkeyWords(stuck.passkey, null, { headed: stuck.headed === true }) : null;
    // the desktop note only where the window IS on a desktop (lane browser-passkey-chrome's fix: Chrome says it is headed
    // here, but its window — and the tab-modal dialog in it — is on the CLI's own Xvfb, which nobody sees)
    const rung = ((w.kk.browserOf(w.prof.id) || {}).display || {}).fallback;
    ok(gateOf(words) && words.title === 'This page is waiting for a passkey (localhost)' && gateOf(words.cancel) && gateOf(rung) && rung.rung === 'hidden-window' && stuck.headed === false && words.desktop === '', `(a) the live view\'s banner: the stuck fact \`passkey\` ⇒ the title, ONE Cancel — and NO desktop note on the hidden-window rung (the keeper\'s display fact: ${rung && rung.rung})`, { stuck, words, rung });
    // (f) the For-you item after 20 s — ONE
    await until(() => FY.adds.length > 0, 22000, 100);
    await sleep(1200);
    const fy = FY.adds[0];
    ok(FY.adds.length === 1 && fy.at - s0 >= 20000 && fy.at - s0 < 21500 && verdictOf(/waiting for a passkey \(localhost\)/.test(fy.item.text)), `(f) ONE For-you item ${fy ? fy.at - s0 : '?'} ms after start`, FY);
    r = await w.cli(['passkey', 'status']);
    say(`passkey status: exit ${r.code}; ${(r.out + r.err).replace(/\s+/g, ' ').slice(0, 200)}`);
    // (b) cancel
    const tc = Date.now();
    r = await w.cli(['passkey', 'cancel']);
    const ab = await until(() => last('pk', 'pk', tc), 3000);
    ok(r.code === 0 && gateOf(ab) && ab.v === 'AbortError' && ab.at - r.exitAt < 1000, `(b) \`passkey cancel\` ⇒ the page's catch reports AbortError ${ab ? ab.at - r.exitAt : '?'} ms after the verb returned (${ab ? ab.at - tc : '?'} ms after it started)`, { r, ab });
    const ended = await until(() => SEEN.find((x) => x.ev === 'end' && x.at >= tc), 2000);
    ok(gateOf(ended) && ended.outcome === 'cancelled' && ended.name === 'AbortError', '(b) the hook reports `end cancelled` (AbortError)', ended);
    const gA = await until(() => { const g = scrimOf(c, 'after'); return g > 240 ? g : null; }, 3000, 100);
    const after = xwins(c);
    say(`the Xvfb's windows after: ${JSON.stringify(after)}; NEW in the tree: ${JSON.stringify(newIn(treeB, xtree(c)))}`);
    ok(gateOf(gA) && gateOf(after) && after.length === before.length, `(b) Chrome's own passkey dialog is GONE after the cancel (grey ${gD} → ${gA}, ${after && after.length} X windows)`, { gA, after });
    const st2 = w.dialogs.stuckForKey(w.KEY);
    ok(!st2 || st2.state !== 'passkey', '(b) the banner goes (the stuck fact is no longer `passkey`)', st2);
    const fr = await until(() => FY.resolves.find((x) => x.id === fy.id), 2000);
    ok(!!fr, '(f) the For-you item resolved itself after the cancel', FY);
    const tn = Date.now();
    r = await w.cli(['click', '#n']);
    const nn = await until(() => last('pk', 'n', tn), 3000);
    ok(r.code === 0 && !!nn, `(b) the next \`click\` acts (the page counted ${nn && nn.v})`, r);
    // (g) password: untouched
    const tp = Date.now();
    r = await w.cli(['click', '#pw']);
    const pw = await until(() => last('pk', 'pw', tp), 5000);
    await sleep(300);
    ok(r.code === 0 && gateOf(pw) && gateOf(/^ok:/.test(pw.v)) && !starts(tp).length, `(g) credentials.get({password:true}) passes through untouched (${pw && pw.v}; no record)`, { pw, SEEN: starts(tp) });
    // (e) runImmediately: the inline script at document start — the same tab (an armed tab's next document)
    const te = Date.now();
    r = await w.cli(['open', U('/early-same')]);
    const es = await until(() => starts(te)[0], 5000);
    ok(gateOf(es) && es.rpId === 'localhost', `(e) a page calling credentials.get in an inline script at document start is hooked on the armed tab (start ${es ? es.at - te : '?'} ms after open)`, { r, SEEN: SEEN.slice(-3) });
    r = await w.cli(['passkey', 'cancel']);
    const ea = await until(() => last('early-same', 'pk', te), 3000);
    ok(gateOf(ea) && ea.v === 'AbortError', `(e) …and cancellable (${ea && ea.v})`, r);
    // (e) a NEW tab: the hook arms after the target appears — measured and said
    const tt = Date.now();
    r = await w.cli(['tab', 'new', U('/early-new')]);
    const ns = await until(() => SEEN.find((x) => x.ev === 'start' && x.at >= tt), 5000);
    say(`(e) a NEW tab's first document: ${ns ? `hooked (start ${ns.at - tt} ms after \`tab new\`)` : 'NOT hooked (no start)'}; tab new exit ${r.code}`);
    await sleep(3200);
    const nv = await w.cli(['passkey', 'status']);
    say(`(e) passkey status on it: ${(nv.out + nv.err).replace(/\s+/g, ' ').slice(0, 220)}`);
    if (ns) { r = await w.cli(['passkey', 'cancel']); const na = await until(() => last('early-new', 'pk', tt), 3000); ok(gateOf(na) && na.v === 'AbortError', `(e) the new tab's ceremony is cancellable (${na && na.v})`, r); }
    else ok(!/passkey_open/.test(nv.out + nv.err), '(e) a new tab\'s unhooked first document never reads passkey_open (the limit, said)', nv);
    // (c) CONTROL 1: a virtual authenticator holding a resident credential — the ceremony completes
    r = await w.cli(['open', U('/vauth')]);
    const cdp = await cdpPage(w, /\/vauth$/);
    if (!cdp) say(`CONTROL 1: no /vauth page target — open exit ${r.code} ${(r.out + r.err).replace(/\s+/g, ' ').slice(0, 200)}; targets ${JSON.stringify((await w.jsonList()).map((x) => x.type + ' ' + x.url))}`);
    // B-1279 (主开发 r9004 / r9008 / r9011): THE TELLING LEG. At 241ae1f28 the agent's click of CONTROL 1 below never ended its ceremony
    // (the page's own report stayed null, no end reached the hub, the product said passkey_open as in leg (a)) while the leg's
    // authenticator stood on the tab. Since row B-8b15 every press verb first runs a cover read on a SHORT session of its own (a new
    // browser socket, the tab attached flat, DOM / Page / Runtime reads only, detached and closed, all before the click), and the vault's
    // fill opens the same kind of session. Neither sends a WebAuthn method, so the one road by which either can touch an authenticator
    // is what the browser does when ANY session on the tab detaches: a fact of the browser, MEASURED here before anybody builds on it.
    // In order, each step's reading printed: (0) an authenticator added on the WATCH's own session of the tab (the product's road for
    // its own; the options and the credential are CONTROL 1's, so a ceremony it serves completes) and read back there; (1) THE BARE
    // FACT: a second session of the leg's own attaches the tab flat, enables DOM only, detaches and closes, then the authenticator is
    // read back on the watch's session; (2) the agent's click through the product's press verb (the guard's own short session), the
    // authenticator read back, the page's own outcome, and once more after the guard's own bound; (3) a click made through the leg's own
    // page session (open above: no second session), the same readings. A step that finds the authenticator gone re-adds it before the
    // next, said. It decides nothing: its one check is that each measure formed. The tab is left as found (the authenticator removed,
    // the domain off) before CONTROL 1 sets up its own. It starts nothing the suite does not start already (one more verb of its own
    // CLI against the world's own hub) and opens nothing outside the run's world (sockets to the world's own Chrome only)
    // 主开发 r9176 (c) — THE ROW READS THE CURE: the world's dialogs wires no passkey store, so its watch pairs nothing on the tab and the
    // door (src/server/browser-dialogs.js tabLetGo) has nothing to bring back. The OLD step (2) read the LEG's authenticator through the
    // agent's click: at ecff94381 it stood because the cover read rode the watch's own session (nothing detached); since the r9092 must
    // the cover read has its own short socket, Chrome drops the tab's whole environment at its detach, and no product road keeps what the
    // product never paired. So steps (0), (1) and (3) keep the leg's own authenticator, as they measure the browser; (3) runs BEFORE (2),
    // and (2) — with CONTROL 1 and its red after it — runs on the PRODUCT's OWN PAIRING (productPairing above: a passkey store with one
    // stored passkey for localhost, the watch's EMPTY authenticator paired at the tab's attach, the door's «paired again» kept)
    let PKW = null;
    const vauthTgt = cdp ? ((await w.jsonList()).find((x) => x.type === 'page' && /\/vauth$/.test(x.url)) || {}).id || null : null;
    {
      const T = {};
      const tgt = vauthTgt;
      const W0 = w.dialogs._watches && w.dialogs._watches.get(String(w.prof.id));
      const tabOf = () => (W0 && W0.targets && tgt ? W0.targets.get(tgt) : null);
      const watchCall = (method, params = {}, ms = 5000) => new Promise((resolve) => {   // the watch's own socket and its own session of the tab
        const e = tabOf();
        if (!W0 || !W0.ws || W0.ws.readyState !== 1 || !e || !e.sid) return resolve({ error: { message: 'no watch session on this tab' } });
        const id = ++W0.id; const tm = setTimeout(() => { if (W0.waiting.delete(id)) resolve({ late: ms }); }, ms);
        W0.waiting.set(id, (m) => { clearTimeout(tm); resolve(m); });
        try { W0.ws.send(JSON.stringify({ id, method, params, sessionId: e.sid })); } catch (err) { W0.waiting.delete(id); clearTimeout(tm); resolve({ error: { message: String(err && err.message) } }); }
      });
      const { privateKey: pkT } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
      let authId = null;
      const pair = async () => {
        const en = await watchCall('WebAuthn.enable', { enableUI: false });
        const a = await watchCall('WebAuthn.addVirtualAuthenticator', { options: { protocol: 'ctap2', transport: 'internal', hasResidentKey: true, hasUserVerification: true, isUserVerified: true } });
        authId = (a && a.result && a.result.authenticatorId) || null;
        const c = authId ? await watchCall('WebAuthn.addCredential', { authenticatorId: authId, credential: { credentialId: Buffer.from('vs-passkey-telling').toString('base64'), isResidentCredential: true, rpId: 'localhost', privateKey: pkT.export({ format: 'der', type: 'pkcs8' }).toString('base64'), userHandle: Buffer.from('vs-user-t').toString('base64'), signCount: 0 } }) : null;
        return { enabled: !!(en && en.result), authenticator: !!authId, credential: !!(c && c.result), said: [en, a, c].map((x) => x && x.error && x.error.message).filter(Boolean).join('; ').slice(0, 160) || undefined };
      };
      const known = async () => {
        if (!authId) return { answered: false, said: 'no authenticator was added' };
        const g = await watchCall('WebAuthn.getCredentials', { authenticatorId: authId });
        if (g && g.late) return { answered: false, said: `no answer in ${g.late} ms` };
        return g && g.result ? { answered: true, known: true, signCount: (g.result.credentials || []).map((c) => c.signCount) } : { answered: true, known: false, said: String((g && g.error && g.error.message) || '(an empty answer)').slice(0, 160) };
      };
      const knownSaid = (a) => (a.known ? `KNOWN (sign count ${a.signCount.join('/')})` : `UNKNOWN (${a.said})`);
      const pageText = async () => { const g = await watchCall('Runtime.evaluate', { expression: "document.getElementById('out').textContent", returnByValue: true }); return g && g.result && g.result.result ? String(g.result.result.value) : `(no answer${g && g.late ? ` in ${g.late} ms` : ''})`; };
      const settled = (t0) => until(() => { const x = last('vauth', 'pk', t0); return x && x.v !== 'started' ? x : null; }, 8000);
      const freePage = async (t0, step) => { const cx = await w.cli(['passkey', 'cancel']); const oc = await until(() => { const x = last('vauth', 'pk', t0); return x && x.v !== 'started' ? x : null; }, 3000); say(`(c) the telling leg's ceremony of step ${step} did not settle in 8 s: cancelled through the product's verb so the next starts on a free page (exit ${cx.code}, the page then ${oc ? oc.v : null})`); };
      const readd = async (step) => { const k = await known(); if (!k.known) { T[`readded${step}`] = await pair(); say(`(c) the telling leg: the authenticator was gone before step ${step}; added again on the watch's session (${JSON.stringify(T[`readded${step}`])})`); } };
      const GUARD_MS = Number((/coverReadMs = (\d+)/.exec(fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8')) || [])[1]) || 600;   // the press guard's own bound (row B-8b15)
      T.tab = { target: !!tgt, watched: !!(tabOf() && tabOf().sid) };
      // (0) on the watch's own session
      T.s0 = { paired: await pair() }; T.s0.auth = await known();
      say(`(c) the telling leg (0): an authenticator added on the watch's own session of the tab reads ${knownSaid(T.s0.auth)} there`);
      // (1) THE BARE FACT
      const S1 = await flatSession(w, tgt);
      const d1 = S1 ? await S1.send('DOM.enable') : null;
      const x1 = S1 ? await S1.detach() : null;
      if (S1) S1.close();
      await sleep(300);   // the browser's own teardown of that session
      T.s1 = { attached: !!S1, domEnabled: !!(d1 && d1.result), detached: !!(x1 && x1.result), auth: await known() };
      console.log(`  · (c) THE BARE FACT (主开发 r9011): a second session of the leg's own attached the tab flat (${T.s1.attached}), enabled DOM only (${T.s1.domEnabled}), detached (${T.s1.detached}) and closed its socket; the authenticator added on the watch's own session then reads ${knownSaid(T.s1.auth)}`);
      // (3) a click through the leg's own page session (open above: no second session)
      await readd(3);
      const t3 = Date.now(), e3 = w.events.length;
      const c3 = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: "document.getElementById('go').click(), 'clicked'", userGesture: true, returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
      const o3 = await settled(t3);
      T.s3 = { clicked: !!(c3 && c3.result && !c3.error), started: starts(t3).length > 0, page: o3 ? o3.v : null, pageText: await pageText(), auth: await known(), states: w.events.slice(e3).map((x) => x.state) };
      say(`(c) the telling leg (3), a click through the leg's own page session: the page ${T.s3.page}, the authenticator ${knownSaid(T.s3.auth)}`);
      if (!o3) await freePage(t3, 3);
      // 主开发 r9032: TWO MORE ROADS people run today, each measured on the same armed tab, the authenticator read KNOWN before it.
      // (5) AN IFRAME of another origin (127.0.0.1 beside the page's localhost: its own target under site isolation; the watch's own frame
      // sessions attach such targets): a session of the leg's own attaches THE IFRAME's target flat, enables DOM, detaches and closes its
      // socket, then the read-back on the watch's tab session; the iframe is then removed (the tab as found) and read once more
      await readd(5);
      const FRAME = `http://127.0.0.1:${PORT}/frame-telling`;
      T.s5 = { before: await known() };
      const fa = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: `(() => { const f = document.createElement('iframe'); f.id = 'vs-telling-frame'; f.src = ${JSON.stringify(FRAME)}; document.body.appendChild(f); return 'added'; })()`, returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
      T.s5.added = !!(fa && fa.result && !fa.error);
      const S5 = T.s5.added ? await frameSession(w, (x) => x.type === 'iframe' && String(x.url || '').startsWith(FRAME), 5000) : { ok: false, why: 'the iframe was not added', close: () => { } };
      T.s5.target = !!S5.ok; if (!S5.ok) T.s5.why = S5.why;
      const d5 = S5.ok ? await S5.send('DOM.enable') : null;
      const x5 = S5.ok ? await S5.detach() : null;
      S5.close();
      await sleep(300);   // the browser's own teardown of that session
      T.s5.domEnabled = !!(d5 && d5.result); T.s5.detached = !!(x5 && x5.result); T.s5.auth = await known();
      console.log(`  · (c) the telling leg (5) AN IFRAME (主开发 r9032): a session of the leg's own attached the iframe's own target flat (${T.s5.target}${T.s5.why ? ': ' + T.s5.why : ''}), enabled DOM (${T.s5.domEnabled}), detached (${T.s5.detached}) and closed its socket; the authenticator then reads ${knownSaid(T.s5.auth)}`);
      const fr = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: "(() => { const f = document.getElementById('vs-telling-frame'); if (f) f.remove(); return 'removed'; })()", returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
      await sleep(300);
      T.s5.afterRemoval = { removed: !!(fr && fr.result && !fr.error), auth: await known() };
      say(`(c) the telling leg (5), the iframe removed again (the watch's own frame session of it goes with it): the authenticator reads ${knownSaid(T.s5.afterRemoval.auth)}`);
      // (6) A PAGE SOCKET of the keeper's kind: a WebSocket of the leg's own to the tab's own page endpoint of the browser's debugging port
      // (the address the keeper's page reads use), one Page read on it, then closed; then the read-back
      await readd(6);
      T.s6 = { before: await known() };
      const pageWs = ((await w.jsonList()).find((x) => x.id === tgt) || {}).webSocketDebuggerUrl || null;
      Object.assign(T.s6, pageWs ? await pageSocketRead(pageWs, 'Page.getFrameTree') : { opened: false, read: false, why: 'the tab names no page endpoint' });
      await sleep(300);
      T.s6.auth = await known();
      console.log(`  · (c) the telling leg (6) A PAGE SOCKET (主开发 r9032): a socket of the leg's own to the tab's page endpoint opened (${T.s6.opened}${T.s6.why ? ': ' + T.s6.why : ''}), one Page read answered (${T.s6.read}), closed; the authenticator then reads ${knownSaid(T.s6.auth)}`);
      // the tab as found: the authenticator removed, the domain off (CONTROL 1 below enables its own)
      if (authId) T.left = { removed: !!((await watchCall('WebAuthn.removeVirtualAuthenticator', { authenticatorId: authId })) || {}).result };
      T.left = { ...(T.left || {}), disabled: !!((await watchCall('WebAuthn.disable')) || {}).result };
      // (2) THE AGENT's CLICK THROUGH THE PRESS VERB, ON THE PRODUCT's OWN PAIRING (r9176 (c)): the leg's authenticator gone (above),
      // the world's dialogs swapped for the leg's own with the passkey store; the cover read's short socket ends at the door, which
      // reads the product's authenticator LOST and pairs it again (its own words kept); the page's ceremony then loads the stored key
      PKW = await productPairing(w, tgt, cdp);
      // (2a) THE BASELINE (主开发 r9192 (a)): the leg's OWN click (its page socket: no cover read, no second session) on the product's
      // own pairing with the stored passkey — a sign-in that needs no door. Read as (2) is
      const t2a = Date.now(), e2a = w.events.length;
      const c2a = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: "document.getElementById('go').click(), 'clicked'", userGesture: true, returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
      const o2a = await settled(t2a);
      T.s2a = { reloaded: PKW.reloaded, clicked: !!(c2a && c2a.result && !c2a.error), started: starts(t2a).length > 0, page: o2a ? o2a.v : null, auth: await PKW.known(), stored: PKW.storedCount(), states: w.events.slice(e2a).map((x) => x.state), hook: hookOf(t2a) };
      say(`(c) the telling leg (2a), THE BASELINE (r9192 (a)): the leg's own click on the product's own pairing (the page loaded again after its watch armed: ${T.s2a.reloaded}): the page ${T.s2a.page}, the product's authenticator ${knownSaid(T.s2a.auth)}, the stored passkey's sign count ${T.s2a.stored}; the hook ${JSON.stringify(T.s2a.hook)}`);
      if (!o2a) await freePage(t2a, '2a');
      const a2 = PKW.tab() && PKW.tab().pk ? PKW.tab().pk.auth : null;
      const t2 = Date.now(), e2 = w.events.length, g2 = w.coverLog.length, j2 = PKW.journal.length;
      const c2 = await w.cli(['click', '#go']);
      const o2 = await settled(t2);
      const a2now = PKW.tab() && PKW.tab().pk ? PKW.tab().pk.auth : null;
      T.s2 = { store: { planted: PKW.planted, paired: PKW.paired }, exit: c2.code, started: starts(t2).length > 0, page: o2 ? o2.v : null, auth: await PKW.known(), pairedAgain: !!a2 && !!a2now && a2now !== a2, stored: PKW.storedCount(), states: w.events.slice(e2).map((x) => x.state), guard: w.coverLog.slice(g2).map((x) => x.m), words: PKW.journal.slice(j2).map((x) => x.m), hook: hookOf(t2) };
      await sleep(GUARD_MS);
      T.s2.later = { ms: GUARD_MS, page: (last('vauth', 'pk', t2) || {}).v || null, auth: await PKW.known(), stored: PKW.storedCount(), states: w.events.slice(e2).map((x) => x.state) };
      say(`(c) the telling leg (2), the agent's click through the press verb ON THE PRODUCT's OWN PAIRING (r9176 (c); a store with one stored passkey: ${T.s2.store.planted}, the watch's authenticator paired at the attach: ${T.s2.store.paired}): the page ${T.s2.page}, the product's authenticator ${knownSaid(T.s2.auth)} (paired again: ${T.s2.pairedAgain}; the stored passkey's sign count ${T.s2.stored}); ${GUARD_MS} ms later ${knownSaid(T.s2.later.auth)}; the guard said ${JSON.stringify(T.s2.guard)}; the product's own words ${JSON.stringify(T.s2.words)}; the hook ${JSON.stringify(T.s2.hook)}`);
      if (!o2) await freePage(t2, 2);
      // (7) B-8b15 STAGE 2 (主开发 r9047 line 9 / r9228): A LIVE VIEW's END, then A PICTURE, on the product's own pairing — the keeper's own
      // doors (watchTabFor, captureTabFor) open the tab's PAGE socket (src/server/browser-viewport.js openPageSocket); its close tells the
      // viewport's ONE listener, the watch's door reads the authenticator back and pairs it again. Read back after each (paired again: a
      // new id), the product's own words kept; then a ceremony by the leg's own click (no door of its own) signs with the stored key
      const tgtK = { ok: true, kind: 'attachment', profileId: w.prof.id };
      const authNow = () => (PKW.tab() && PKW.tab().pk ? PKW.tab().pk.auth : null);
      const roadOf = async (name, open) => {
        const a0 = authNow(), j0 = PKW.journal.length; let opened = null;
        try { opened = await open(); } catch (err) { opened = { ok: false, error: String(err && err.message).slice(0, 120) }; }
        const back = await until(async () => { const a = authNow(); if (!a || a === a0) return null; const k = await PKW.known(); return k.known ? { a, k } : null; }, 4000, 30);
        return { name, opened: !!(opened && opened.ok !== false), pairedAgain: !!back, auth: back ? back.k : await PKW.known(), words: PKW.journal.slice(j0).map((x) => x.m) };
      };
      const live = await roadOf('a live view\'s end', async () => { const h = await w.kk.watchTabFor(tgtK, tgt, {}); await sleep(400); if (h && typeof h.close === 'function') h.close(); return h; });
      const pic = await roadOf('a picture', () => w.kk.captureTabFor(tgtK, tgt));
      const t7 = Date.now(), e7 = w.events.length, stored7 = PKW.storedCount();
      const c7 = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: "document.getElementById('go').click(), 'clicked'", userGesture: true, returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
      const o7 = await settled(t7);
      T.s7 = { live, pic, clicked: !!(c7 && c7.result && !c7.error), started: starts(t7).length > 0, page: o7 ? o7.v : null, stored0: stored7, stored: PKW.storedCount(), states: w.events.slice(e7).map((x) => x.state), hook: hookOf(t7) };
      say(`(c) the telling leg (7), STAGE 2's roads ON THE PRODUCT's OWN PAIRING (r9047 line 9): after ${live.name} (opened ${live.opened}) the product's authenticator ${knownSaid(live.auth)}, paired again ${live.pairedAgain}, its words ${JSON.stringify(live.words)}; after ${pic.name} (opened ${pic.opened}) ${knownSaid(pic.auth)}, paired again ${pic.pairedAgain}, its words ${JSON.stringify(pic.words)}; then the leg's own click: the page ${T.s7.page}, the stored count ${T.s7.stored}, the hook ${JSON.stringify(T.s7.hook)}`);
      if (!o7) await freePage(t7, 7);
      // (7b) THE SCENE A PERSON MEETS (主开发 r9270 (1)(b)), MEASURED: a live view's twice-a-second picture road on a background tab (the
      // stream's pollBackground → the keeper's captureTabFor; here the leg's own 500 ms loop of the same door, each picture a page socket
      // whose close the door hears) WHILE the page asks passkey ceremonies — the leg's own click, one after another for SCENE_MS: how
      // many complete, how many pairings in that minute, how many journal lines. If a ceremony does not survive an authenticator
      // replaced under it, that is THE reading to send at once (r9270: then the road needs one kept socket for the life of the view)
      const SCENE_MS = 60000, PIC_MS = 500;
      const pairsNow = () => (PKW.tab() && PKW.tab().pk && PKW.tab().pk.pairs) || 0;
      const pairs0 = pairsNow(), j7b = PKW.journal.length, st7b = PKW.storedCount();
      let stopPics = false, pics = 0, picFails = 0;
      const picLoop = (async () => { while (!stopPics) { const tp = Date.now(); try { const r = await w.kk.captureTabFor(tgtK, tgt); if (r && r.ok !== false) pics++; else picFails++; } catch { picFails++; } const left = PIC_MS - (Date.now() - tp); if (left > 0) await sleep(left); } })();
      const cer = []; const tS = Date.now();
      while (Date.now() - tS < SCENE_MS) {
        const tc = Date.now();
        const cc = cdp ? await Promise.race([cdp.send('Runtime.evaluate', { expression: "document.getElementById('go').click(), 'clicked'", userGesture: true, returnByValue: true }), sleep(5000).then(() => ({ late: 5000 }))]) : null;
        const oc = await settled(tc);
        cer.push({ ms: Date.now() - tc, clicked: !!(cc && cc.result && !cc.error), page: oc ? oc.v : null, pairsAt: pairsNow() - pairs0 });
        if (!oc) await freePage(tc, '7b');
        await sleep(1500);
      }
      stopPics = true; await picLoop;
      T.s7b = { ms: Date.now() - tS, picMs: PIC_MS, pics, picFails, ceremonies: cer.length, ok: cer.filter((x) => x.page === 'ok').length, outcomes: [...new Set(cer.map((x) => String(x.page)))], pairs: pairsNow() - pairs0, stored: PKW.storedCount() - st7b, lines: PKW.journal.slice(j7b).filter((x) => /paired again/.test(x.m)).length, each: cer };
      say(`(c) THE SCENE A PERSON MEETS (r9270 (1)(b)), MEASURED: ${T.s7b.pics} pictures (${T.s7b.picFails} failed) every ${PIC_MS} ms for ${Math.round(T.s7b.ms / 1000)} s while the page asked ${T.s7b.ceremonies} ceremonies: ${T.s7b.ok} completed ok (outcomes ${JSON.stringify(T.s7b.outcomes)}), the stored count +${T.s7b.stored}; ${T.s7b.pairs} pairings in that time, ${T.s7b.lines} journal line(s)`);
      say(`(7b) THE PAIR (主开发 r9388 (1)): ok ${T.s7b.ok} of ${T.s7b.ceremonies} ceremonies${T.s7b.ok < T.s7b.ceremonies ? ' — BELOW: a ceremony did not survive its authenticator replaced under it; this reading goes to 主开发 at once (r9270: the kept-socket ten lines are owed)' : ' — every ceremony completed'}`);
      console.log(`  · (c) THE TELLING LEG (主开发 r9008 / r9011), MEASURED: ${JSON.stringify(T)}`);
      const formed = T.tab.watched && T.s0.auth.known && T.s1.attached && T.s1.detached && T.s1.auth.answered && T.s2.store.planted && T.s2.store.paired && T.s2a.started && T.s2.started && T.s7.live.opened && T.s7.pic.opened && T.s7.started && T.s2.auth.answered && T.s3.started && T.s3.auth.answered && T.s5.target && T.s5.detached && T.s5.auth.answered && T.s6.opened && T.s6.read && T.s6.auth.answered;
      const said = `(1) after a second session's flat attach and detach: ${knownSaid(T.s1.auth)}; (3) the leg's own click: the page ${T.s3.page}, ${knownSaid(T.s3.auth)}; (5) after the iframe's own target was attached and detached: ${knownSaid(T.s5.auth)}; (6) after a page socket opened, read and closed: ${knownSaid(T.s6.auth)}; (2a) the baseline, the leg's own click on the product's own pairing: the page ${T.s2a.page} (held: ${T.s2a.hook.held}); (2) the agent's click on the product's own pairing: the page ${T.s2.page}, ${knownSaid(T.s2.auth)} (paired again: ${T.s2.pairedAgain}, the stored sign count ${T.s2.stored}), ${GUARD_MS} ms later ${knownSaid(T.s2.later.auth)}; (7) after a live view's end: paired again ${T.s7.live.pairedAgain}, ${knownSaid(T.s7.live.auth)}; after a picture: paired again ${T.s7.pic.pairedAgain}, ${knownSaid(T.s7.pic.auth)}; the leg's own click then: the page ${T.s7.page}`;
      // 主开发 r9027: THE BOX TOLD (row 2575 at 690117ee5): (1) UNKNOWN after a second session's flat attach and detach, (2) UNKNOWN after
      // the press verb's guard, (3) KNOWN and signed with no second session — the product's (lane bl-tests-chrome's cure, r9026). The leg
      // JUDGES step (3) only: the road with no second session keeps the authenticator and the ceremony completes (a red there is a new
      // fact); (1) and (2) stay measures until that cure, then they turn into its own asserts. (4), the vault's own fill, cannot be made in
      // this world: it holds no vault, and its profile is unmediated (a login fill runs only on a local mediated channel, vault-login
      // r29, refused before any session opens); a mediated profile is a new browser behind a mediator — asked of lane bl-vault's suite.
      // r9176 (c): (2) now runs on the PRODUCT's own pairing (productPairing), measured here; CONTROL 1 below judges that ceremony
      if (formed) {
        console.log(`  · (c) THE TELLING LEG (主开发 r9011 / r9027 / r9032), measured — steps (1), (5) and (6) measure the browser, (2) the product's own pairing (CONTROL 1 below judges its ceremony): ${said}`);
        ok(T.s3.page === 'ok' && T.s3.auth.known === true && T.s3.auth.signCount.some((x) => Number(x) >= 1), `(c) THE TELLING LEG (3), judged (主开发 r9027): a click through the leg's own page session with no second session — the page ${T.s3.page}, the authenticator ${knownSaid(T.s3.auth)}: it keeps the authenticator and signs`, T.s3);
        // (7) JUDGED (主开发 r9270 (1)(a)): after a live view's end AND after a picture the product's authenticator was paired again and is
        // KNOWN, and the ceremony after them completes on the product's own pairing — the page ok, the stored passkey's count one higher
        ok(T.s7.live.pairedAgain && T.s7.live.auth.known === true && T.s7.pic.pairedAgain && T.s7.pic.auth.known === true && T.s7.page === 'ok' && T.s7.stored === T.s7.stored0 + 1,
          `(c) THE TELLING LEG (7), judged (r9270 (1)(a)): after ${T.s7.live.name} paired again ${T.s7.live.pairedAgain}, ${knownSaid(T.s7.live.auth)}; after ${T.s7.pic.name} paired again ${T.s7.pic.pairedAgain}, ${knownSaid(T.s7.pic.auth)}; then the ceremony: the page ${T.s7.page}, the stored count ${T.s7.stored0} → ${T.s7.stored}`, T.s7);
      }
      else ok(false, `(c) THE TELLING LEG NOT FORMED (主开发 r9011): the watch's session of the tab (${T.tab.watched}), the authenticator at (0) (${!!T.s0.auth.known}), the second session's attach and detach (${T.s1.attached}, ${T.s1.detached}), the product's store and its pairing at (2) (${T.s2 && T.s2.store && T.s2.store.planted}, ${T.s2 && T.s2.store && T.s2.store.paired}), a ceremony at (2) and (3) (${T.s2 && T.s2.started}, ${T.s3.started}), stage 2's roads at (7) (${T.s7 && T.s7.live && T.s7.live.opened}, ${T.s7 && T.s7.pic && T.s7.pic.opened}), the iframe's own target at (5) (${T.s5.target}${T.s5.why ? ': ' + T.s5.why : ''}), the page socket at (6) (${T.s6.opened}, ${T.s6.read}) or a read-back went unanswered — ${said}`, T);
    }
    // CONTROL 1 ON THE PRODUCT's OWN PAIRING (主开发 r9176 (c)): its old form added the LEG's authenticator on the leg's own page session
    // (WebAuthn.enable + addVirtualAuthenticator + a resident credential) and clicked through the agent's verb — since the r9092 must the
    // cover read's short socket drops that environment and nothing of the product's brings back what the product never paired (row 2587).
    // Now: the passkey store's ONE stored passkey for localhost (policy yes) and the watch's EMPTY authenticator the product paired; the
    // gate loads the stored key at the ceremony
    if (!PKW) PKW = await productPairing(w, vauthTgt, cdp);
    const pairedC = await until(() => { const e = PKW.tab(); return e && e.pk && e.pk.auth ? e.pk.auth : null; }, 8000);
    ok(gateOf(PKW.planted) && gateOf(pairedC), 'CONTROL 1 (r9176 (c)): the PRODUCT\'s own pairing — the watch\'s EMPTY authenticator on the tab, ONE stored passkey for localhost (policy yes) in its passkey store', { planted: PKW.planted, paired: !!pairedC, stored: PKW.storedCount() });
    const tv = Date.now(); const ev0 = w.events.length;
    // r4456 (the flake census, round 2): the hook's `end` reaches the server by its CDP binding, a channel apart from the page's own
    // report (vo) — so the leg WAITS for the `end` record (generous, its expiry a named harness line), then reads the events: a
    // passkey_open is said only for a record still pending (src/browser-passkey.js passkeyVerdict), so once the ceremony's end is in
    // none can come for it — «never passkey_open» is read after that end, never after a fixed 3300 ms.
    // PLACED FIRST, RED AT WILL: the leg's own record of the end HELD (the product applies it at once): read as the leg stood (right
    // after the page's report) the end «is not there» — the control red with nothing wrong; the wait reads it once let go
    SEEN_HOLD.end = true;
    r = await w.cli(['click', '#go']);
    const vo = await until(() => last('vauth', 'pk', tv) && last('vauth', 'pk', tv).v !== 'started' ? last('vauth', 'pk', tv) : null, 8000);
    const heldEnd = await until(() => (SEEN_HOLD.held.some((x) => x.at >= tv) ? true : null), 15000);
    const asStood = SEEN.find((x) => x.ev === 'end' && x.at >= tv) || null;
    SEEN_HOLD.end = null; SEEN.push(...SEEN_HOLD.held.splice(0));   // let go
    const ve = await until(() => SEEN.find((x) => x.ev === 'end' && x.at >= tv) || null, 15000);
    if (!ve) say('HARNESS (c): the hook\'s `end` record did not reach the server within 15000 ms');
    ok(!!(vo && heldEnd && asStood === null && ve), `(c) CONTROL 1 PLACED (r4456): the end's record HELD, read as the leg stood (right after the page said ${vo && vo.v}) there is no end (${asStood === null}) — the control red with nothing wrong; the wait reads it once let go (${ve && ve.outcome})`, { vo, asStood, ve });
    const applied = await until(() => endedByProduct(w.events.slice(ev0)) || null, 15000);
    if (!applied) say('HARNESS (c): the product did not say «none» after the ceremony\'s «pending» within 15000 ms (its end never applied)');
    ok(gateOf(vo) && vo.v === 'ok' && gateOf(ve) && ve.outcome === 'ok' && gateOf(applied) && !w.events.slice(ev0).some((e) => e.state === PK.PASSKEY_OPEN_CODE), `(c) CONTROL 1: the ceremony completes — \`end ok\`, the page says ${vo && vo.v}, and once the PRODUCT has applied the end (its own «none» after «pending»: ${!!applied}) never passkey_open (${w.events.slice(ev0).map((e) => e.state).join(' → ')})`, { vo, ve, ev: w.events.slice(ev0), hook: hookOf(tv) });
    // ITS RED (r4579): a COPY of the product's apply that DROPS the end's match (src/browser-passkey.js applyEvent's record lookup cut,
    // through the one door for a control's edit): the record stays pending and the product says passkey_open from its own timer. The
    // reading of 8b5064ba9 (the events read at the end's arrival) is green there; the reading above waits for the product's «none», which
    // never comes, and sees the code: red
    {
      const pksrc = fs.readFileSync(path.join(REPO, 'src/browser-passkey.js'), 'utf8');
      const MATCH = "  const r = records.find((x) => x.n === ev.id && x.ctx === (Number(ctx) || 0) && x.outcome === 'pending');";
      const MPK = MUT.load('src/browser-passkey.js', editAnchor(pksrc, MATCH, '  const r = null;', 'src/browser-passkey.js'), 'no-end-match');
      PK_MUT.fn = MPK.applyEvent;
      const tr = Date.now(), evr0 = w.events.length;
      r = await w.cli(['click', '#go']);
      const endR = await until(() => SEEN.find((x) => x.ev === 'end' && x.at >= tr) || null, 15000);
      const oldRead = !!endR && !w.events.slice(evr0).some((e) => e.state === PK.PASSKEY_OPEN_CODE);   // 8b5064ba9's reading, at the end's arrival
      const said = await until(() => (w.events.slice(evr0).some((e) => e.state === PK.PASSKEY_OPEN_CODE) ? true : null), 15000);
      PK_MUT.fn = null;
      const evr = w.events.slice(evr0), curedRead = endedByProduct(evr) && !evr.some((e) => e.state === PK.PASSKEY_OPEN_CODE);
      if (!said) say('HARNESS (c) RED: the product did not say passkey_open within 15000 ms of a start whose end it never matched');
      ok(!!(endR && oldRead && said && !curedRead), `(c) CONTROL 1's RED (r4579): a copy of the product's apply that drops the end's match — the end arrived (${!!endR}), the record stayed pending and the product said passkey_open (${!!said}); the reading at the end's arrival was GREEN (${oldRead}), the reading after the product's own «none» is RED (${evr.map((e) => e.state).join(' → ')})`, { evr });
    }
    if (PKW) { say(`(c) the stored passkey's sign count after CONTROL 1 and its red: ${PKW.storedCount()}`); await PKW.done(); }
    if (cdp) cdp.close();
    // B-23e3 SHAPE A (主开发 r9945 / r9955): FROM WHICH MOMENT A SAME-ORIGIN POPUP's ASK IS SEEN, on this build. The agent's page opens a
    // same-origin popup (its window KEPT from its empty document to its page) that asks at a placed moment: in its first script, then 25,
    // 50, 100, 200 and 300 ms after it; each: SEEN (a start heard by the watch, with its count) or NOT, printed — the kb's words for the
    // measured build come from this one reading — said, never judged (主开发 r10006 R3: a timed margin a loaded box misses with nothing
    // wrong). JUDGED, BY ORDER (主开发 r10081): a popup that asks only once the hub's own state says this arm's reporter stands on ITS tab's
    // current document IS seen, with ONE start; the two reds stand after CONTROL 2. Before the reporter stands an ask is under road (ii)'s
    // words. Last of this world's legs: popups end its turn
    {
      r = await w.cli(['open', U('/popper')]);
      const pop = await cdpPage(w, /\/popper$/);
      const moments = [];
      let judged = null;   // 主开发 r10006 (R3): the one judged ask, by order
      if (!pop) say(`SHAPE A's moments: no /popper page target — open exit ${r.code}; nothing read`);
      else {
        for (const ms of [0, 25, 50, 100, 200, 300]) {
          const tag = 'late' + ms, t0 = Date.now();
          await pop.send('Runtime.evaluate', { expression: `window.open('/late?ms=${ms}&tag=${tag}', '_blank'), 'opened'`, userGesture: true });
          const end = await until(() => last(tag, 'pk', t0), ms + 6000);
          const asked = last(tag, 'asked', t0);
          const st = starts(t0).filter((x) => x.rpId === 'localhost' && (!end || x.at <= end.at + 50));
          moments.push({ ms, asked: !!asked, seen: st.length > 0, starts: st.length, end: end ? end.v : null });
          await sleep(300);   // the popup closes itself after its end
        }
        judged = await judgedAsk(w, pop);   // 主开发 r10081 (d): by order, on the hub's own state for ITS popup's tab and current document
        pop.close();
      }
      say(`SHAPE A (r9955): a same-origin popup's ask, by its moment after the popup's first script — ${moments.map((m) => `${m.ms === 0 ? 'in its first script' : m.ms + ' ms'}: ${m.seen ? `SEEN (${m.starts} start${m.starts === 1 ? '' : 's'})` : 'NOT seen'}${m.asked ? '' : ' (the page never asked)'}`).join('; ')}`);
      ok(!!judged && !judged.notFormed && judged.stands && judged.go && judged.asked && judged.starts === 1, !judged ? 'SHAPE A (r10036): NOT FORMED — no /popper page to open the judged popup from (a harness miss, not the product\'s red)' : judged.notFormed ? `SHAPE A (r10036): NOT FORMED — ${judged.notFormed} (a harness miss, not the product's red)` : `SHAPE A (r9945 / r10081): a same-origin popup's ask made AFTER the hub's own state says this arm's reporter stands on ITS tab's current document IS seen, with ONE start (judged by order; the six timed moments above are said only)`, { judged, moments });
    }
    await w.close();
  }
  // (d) CONTROL 2: the hook never armed
  const dsrc = fs.readFileSync(path.join(REPO, 'src/server/browser-dialogs.js'), 'utf8');
  // the product line as it stands (2.369.271, f57d1cbe9, added executionContextName: the hook's binding lives in its own world); the needle
  // was the line before it — this control never ran on the declared driver until the box read it (row 438, r2876's gate), so nobody saw it
  const needle = "const r1 = await armCall('Runtime.addBinding', { name: e.pk.binding, executionContextName: w.pkWorld });";   // B-23e3 (r10891): the arm's calls go through armCall (the owed mode)
  ok(verdictOf(dsrc.includes(needle)), 'CONTROL 2: the addBinding step is where this suite removes it');
  const Dmut = MUT.load('src/server/browser-dialogs.js', editAnchor(dsrc, needle, 'const r1 = null;', "src/server/browser-dialogs.js"), 'no-arm');
  let wc = null;
  try { wc = await world('ctl', { Dmod: Dmut }); } catch (e) { skip(`CONTROL 2: the keeper could not launch a browser here: ${e && e.message}`); }
  if (wc) {
    let r = await wc.cli(['open', U('/ctl')]);
    const tk = Date.now();
    r = await wc.cli(['click', '#go']);
    const inflight = wc.cli(['wait', '5000']);
    await sleep(3600);
    const fl = await inflight;
    const s = await wc.cli(['passkey', 'status']);
    const st = wc.dialogs.stuckForKey(wc.KEY);
    ok(!starts(tk).length && gateOf(/cannot see passkey requests/.test(s.out + s.err)) && (!st || st.state !== 'passkey') && fl.code === 0 && fl.ms >= 4800 && !/passkey_open/.test(fl.out + fl.err) && !wc.events.length, `(d) CONTROL 2: a watch whose hook never armed ⇒ \`unknown\`, no banner, the verb in flight not woken (\`wait 5000\` exited ${fl.code} after ${fl.ms} ms)`, { s, st, fl, ev: wc.events });
    await wc.close();
  }
  // 主开发 r10081 (d): SHAPE A's TWO REDS, each a world over a copy of the product, the judged ask sent after its wait whatever the state
  // said: «the state before the evaluate» (the setter moved ahead of the put, and the put made late: the ask goes on a «yes» while no
  // reporter stands — not seen, red by order); «no reporter put» (the put returns at once: the state never says «yes»; the ask is not seen)
  {
    const SET_LINE = "    if (stood && mark) (e.pk.reporterStands || (e.pk.reporterStands = new Map())).set(String(fid), mark);\n", PUT_LINE = "    const iso = await call(w, 'Page.createIsolatedWorld', { frameId: fid, worldName: w.pkWorld }, sid);\n";
    const early = editAnchor(editAnchor(dsrc, SET_LINE, '    if (false) { /* RED: the setter moved ahead of the put */ }\n', 'src/server/browser-dialogs.js'), PUT_LINE, "    if (mark) (e.pk.reporterStands || (e.pk.reporterStands = new Map())).set(String(fid), mark);\n    await new Promise((r) => setTimeout(r, 3000));   // RED: the reporter put late, the state already «yes»\n" + PUT_LINE, 'src/server/browser-dialogs.js');
    const none = editAnchor(dsrc, '    if (!sid || !fid) return false;\n', '    return false;   // RED: no reporter is ever put\n', 'src/server/browser-dialogs.js');
    for (const [tag, text, judge, words] of [
      ['red-state-early', early, (j) => j.stands && j.go && j.asked && j.starts === 0, "SHAPE A RED «the state before the evaluate» (r10081 (d)): the state said «yes» before the reporter stood, the ask went on it — and it was NOT seen (red by order)"],
      ['red-no-reporter', none, (j) => !j.stands && j.go && j.asked && j.starts === 0, "SHAPE A RED «no reporter put» (r10081 (d)): the state never said «yes»; the ask sent anyway was NOT seen"],
    ]) {
      let wr = null;
      try { wr = await world(tag, { Dmod: MUT.load('src/server/browser-dialogs.js', text, tag) }); } catch (e) { say(`${words.split(':')[0]}: NOT FORMED — the keeper could not launch a browser here: ${e && e.message}`); }
      if (!wr) continue;
      const ro = await wr.cli(['open', U('/popper')]);
      const pr = await cdpPage(wr, /\/popper$/);
      const jr = pr ? await judgedAsk(wr, pr, { goAnyway: true }) : null;
      if (pr) pr.close();
      ok(!!jr && judge(jr), jr ? words : `${words.split(':')[0]}: NOT FORMED — no /popper page (open exit ${ro.code})`, jr);
      await wr.close();
    }
  }
  // B-23e3 THE RACE ON THE OWED ROAD (主开发 r10145 / r10161, r10785, r10853; r10891: «reshape it on that road and say what it now
  // measures»; its tiny follow r10966 R1–R4). A same-origin popup's first page is HELD by this suite's server until the watch says that
  // popup's READINESS is OWED — r10978: its first Page.enable OR one of its arm's calls, whichever the held load blocks, said by name (one of its four calls unanswered within its bound: rows 2917/2918), then released: the popup commits while the arm is
  // owed, the browser answers, and the SAME arm goes on — the product's own road, no test copy. Its ask is sent once the hub says this arm's
  // reporter stands on its document; its REPORTS PER EVENT are counted (by tab, context, kind and id). Three worlds:
  //   GREEN (the product) — PREMISES (named NOT FORMED when one never comes, counted APART: r10966 R2): the arm owed; the popup's commit
  //     heard; the browser's answer to the owed call; the popup's page; its ask's end. ROWS OF THE LAW (r10966 R1: what the product did on
  //     the owed road, red by their own names): the commit heard while owed is REMEMBERED; the owed arm goes on to ARMED; its reporter STANDS
  //     on the popup's document; ONE report an event (r10853). The owed call, the door's answer and the tab's cause while owed, the
  //     remembered road's answer and the puts on the popup's frame are SAID.
  //   MEASURE (the mark at the put cut) — the same premises; its puts and reports per event SAID: r10145's question (does Chrome make a
  //     second named world for a second put?) is read only where two puts went to the popup's frame.
  //   RED «the release: dropped at the bound» — RETIRED BY NAME (主开发 r10976). Box row 2921 read it NOT FORMED: the held first load
  //     blocked the popup's Page.enable itself, so its arm never began (enable's bound 5 s, a held tab re-asked after 30 s) — WHICH command
  //     the held load blocks is a race this scene does not set. Rows 2917 and 2918 are the release's own reading of that road on a real
  //     Chrome (an arm call unanswered while the popup's first load was held, dropped at its bound, the tab unarmed for its life, its ask
  //     unseen); its law stays judged over the stand-in world: test-browser-passkey-first-doc's red «the release: dropped at the bound».
  // Where the arm was never owed the NOT FORMED says which by the measure beside it — the hold never formed; the held load blocked the
  // popup's Page.enable (the arm never began); or the browser answered every arm call in time (the ONE case the scene is retired on; never
  // on a red). Every wait on the browser with no clock of its own is under ONE named bound (r10966 R3)
  {
    const MARK_LINE = '    if (mark && at.get(String(fid)) === mark) return false;\n';
    const SCENE_WAIT_MS = 15000;   // r10966 R3: the ONE bound of every wait on the browser that has no clock of its own
    const within = async (p, what) => { let t = null; const v = await Promise.race([Promise.resolve(p).catch((e) => ({ threw: String(e && e.message) })), new Promise((r) => { t = setTimeout(() => r({ late: what }), SCENE_WAIT_MS); })]); clearTimeout(t); return v; };
    const lateOf = (v) => (v && typeof v === 'object' && (v.late || v.threw) ? (v.late ? `${v.late} gave no answer within ${SCENE_WAIT_MS / 1000} s` : `${String(v.threw).slice(0, 120)}`) : null);
    const markCut = editAnchor(dsrc, MARK_LINE, '    /* MEASURE: no mark at the put */\n', 'src/server/browser-dialogs.js');
    const reportsOf = (tab, after) => {
      const by = new Map();
      for (const x of SEEN) if (x.at >= after && x.tab === tab && (x.ev === 'start' || x.ev === 'end')) { const k = `${x.ctx}|${x.ev}|${x.id}`; by.set(k, (by.get(k) || 0) + 1); }
      const n = [...by.values()];
      return { events: n.length, max: n.length ? Math.max(...n) : 0, starts: [...by.entries()].filter(([k]) => k.includes('|start|')).reduce((a, [, v]) => a + v, 0), counts: Object.fromEntries(by) };
    };
    const raceRun = async (tag, text) => {
      let W = null;
      try { W = await world(tag, text ? { Dmod: MUT.load('src/server/browser-dialogs.js', text, tag) } : {}); } catch (e) { return { notFormed: `the keeper could not launch a browser here: ${e && e.message}` }; }
      let out = null, onMsg = null, wt = null, send0 = null;
      try {
        const ro = await W.cli(['open', U('/popper')]);
        const pop0 = await within(cdpPage(W, /\/popper$/), 'the opener page\'s own socket');
        if (lateOf(pop0) || !pop0) return { notFormed: lateOf(pop0) || `no /popper page (open exit ${ro.code})` };
        const pop = pop0;
        wt = W.dialogs._watches.get(W.prof.id);
        if (!wt || !wt.ws) { pop.close(); return { notFormed: 'the watch of this browser was not found (no socket to read)' }; }   // r10966 R4
        const puts = []; send0 = wt.ws.send.bind(wt.ws);
        // each reporter put the watch sends, with its ROAD: «arm» while the tab's arm is out (the reach's own put), «after» once it ended
        wt.ws.send = (raw) => { try { const m = JSON.parse(raw); if (m.method === 'Page.createIsolatedWorld') { const x = [...wt.targets.values()].find((y) => y.sid === m.sessionId); puts.push({ sid: m.sessionId, frameId: m.params && m.params.frameId, road: x && x.pk && x.pk.arming ? 'arm' : 'after' }); } } catch { /* */ } return send0(raw); };
        RACE_HOLD.on = true; RACE_HOLD.wait = []; RACE_HOLD.held = 0;
        const t0 = Date.now();
        // the opener TOUCHES the popup's empty document (r10801: a document nobody scripted has no main-world context yet)
        const op = await within(pop.send('Runtime.evaluate', { expression: "(function () { var p = window.open('/late?ms=go&tag=race', '_blank'); try { p.__vsRace = 1; } catch (e) { return 'opened, not touched: ' + e; } return 'opened'; })()", userGesture: true, returnByValue: true }), 'the opener\'s window.open');
        if (lateOf(op)) { pop.close(); return { notFormed: lateOf(op) }; }
        const opener = op && op.result && op.result.result ? String(op.result.result.value) : `no answer (${JSON.stringify(op && (op.error || op.result && op.result.exceptionDetails) || null).slice(0, 200)})`;
        const tabOf = () => [...wt.targets.values()].find((x) => x.opener === pop.id) || null;
        // the page held until the popup's READINESS is OWED (r10978): its first Page.enable, or one of its arm's calls — whichever the held load blocks
        const atOwed = await until(() => { const x = tabOf(); return x && (x.pk.armOwed || (x.enableOwed && !x.enabled)) ? x : null; }, 20000);
        const t = atOwed || tabOf();
        const sid0 = t ? t.sid : null;   // r10976: the popup's session, taken at the owed moment (the page closes itself after its ask, and its detach clears t.sid)
        const heldN = RACE_HOLD.held, armedHeld = !!(t && t.pk.armed && !t.pk.arming);   // the measure beside a NOT FORMED (r10966 R1)
        const owedRoad = !atOwed ? null : t.pk.armOwed ? 'arm' : 'enable';   // r10978: WHICH call the held load blocked — said, both roads judged
        const owedCall = owedRoad === 'arm' ? t.pk.armOwed.method : owedRoad === 'enable' ? 'Page.enable' : null;
        const door = t && atOwed ? await W.dialogs.whenArmed(W.prof.id, t.targetId, { ms: 1000 }) : null;   // r10966 R4: asked with the second it is given
        const lv = W.dialogs.passkeyIn(W.prof.id, null, { late: true }), cause = lv.why || lv.state;   // what the tab says while held: «arm-owed» (the release: no cause)
        // every main-frame commit of the popup heard, with whether its arm was out then and the commit REMEMBERED (keptOwed)
        const commits = [];
        onMsg = (d) => { try { const m = JSON.parse(String(d)); const f = m.method === 'Page.frameNavigated' && m.params && m.params.frame; if (t && f && m.sessionId === t.sid && String(f.id) === String(t.targetId) && !f.parentId) commits.push({ arming: !!t.pk.arming, owed: !!t.pk.armOwed, kept: !!t.pk.keptOwed }); } catch { /* */ } };
        if (t) wt.ws.on('message', onMsg);   // after the watch's own listener: its state as the watch left it
        RACE_HOLD.on = false; for (const f of RACE_HOLD.wait.splice(0)) f();   // the page goes now: it commits while the arm is owed
        const committed = t && owedRoad === 'arm' ? await until(() => (commits.length ? commits[0] : null), 15000) : null;   // on the enable road the tab hears no commit before its enable's answer
        const armEnded = t && atOwed ? await until(() => (t.pk.armDone && !t.pk.arming ? true : null), 15000) : null;
        const armed = !!(t && t.pk.armed);
        const road = t && t.pk.keptRun ? await Promise.race([Promise.resolve(t.pk.keptRun).catch(() => ({ threw: true })), sleep(10000).then(() => ({ late: true }))]) : null;
        const lateMs = t && t.pk.late ? t.pk.late.ms : undefined;   // the reach put the hook into the running document (road (ii)): its age
        const stands = t && armed ? await until(() => (W.dialogs._reporterOn(W.prof.id, t.targetId) === true ? true : null), 10000) : null;
        const jp0 = t ? await within(cdpPage(W, /\/late\?ms=go&tag=race/), 'the race popup page\'s own socket') : null;
        const jp = lateOf(jp0) ? null : jp0;
        const go = !!jp && !!stands;
        const sent = go ? await within(jp.send('Runtime.evaluate', { expression: 'window.__vsGo = 1, true' }), 'the race popup\'s go') : null;
        const end = go && !lateOf(sent) ? await until(() => last('race', 'pk', t0), 8000) : null;
        await sleep(300);   // a second report of the end, if one comes, lands
        const rep = t ? reportsOf(t.targetId, t0) : null;
        const mine = t ? puts.filter((x) => x.sid === sid0 && String(x.frameId) === String(t.targetId)) : [];
        const look = t ? { url: String(t.url || '').slice(0, 60), enabled: !!t.enabled, tabHeld: !!t.heldAt, enableOwed: !!t.enableOwed, armed: !!t.pk.armed, arming: !!t.pk.arming, armDone: !!t.pk.armDone, owed: t.pk.armOwed ? t.pk.armOwed.method : null, ctxs: [...t.pk.ctxs], ctl: t.pk.ctl.size, commits, heldRequests: heldN } : { pop: String(pop.id).slice(0, 8), heldRequests: heldN, tabs: [...wt.targets.values()].map((x) => ({ id: String(x.targetId).slice(0, 8), opener: x.opener ? String(x.opener).slice(0, 8) : null, url: String(x.url || '').slice(0, 40) })) };
        const armLine = (W.journal.find((x) => /did not arm on a tab|got no answer within/.test(x.m)) || {}).m || null;   // r10837 (A): the arm's own journal line, whole
        // r10966 R1: NOT FORMED only for a PREMISE that never came; where the arm was never owed, the measure beside it says which
        const never = !heldN ? `the hold itself did not form (the popup never asked for its page within 20 s; ${heldN} request(s) held)` : t && !t.enabled && !t.pk.arming && !t.pk.armDone ? 'the held first load blocked the popup\'s Page.enable itself, so its arm never began (enable\'s bound 5 s, a held tab re-asked after 30 s): which command the load blocks is a race the scene does not set' : armedHeld ? 'the browser answered every arm call in time while the page was held (no call owed: this Chrome gives the scene no race — the one case it is retired on)' : 'the arm was neither owed nor ended within 20 s while the page was held';
        const notFormed = !t ? 'no popup tab was tracked' : !atOwed ? never : owedRoad === 'arm' && !committed ? 'the popup never committed within 15 s of the release' : !armEnded ? (owedRoad === 'enable' && t.enableOwed ? 'the browser never answered the owed enable within 15 s of the release (the tab said its cause meanwhile)' : 'the browser never answered the owed call within 15 s of the release (the tab said its cause meanwhile)') : null;
        // the ROWS OF THE LAW, once the premises came (GREEN and MEASURE): what the product did on the owed road
        const law = !notFormed ? { road: owedRoad, kept: owedRoad === 'arm' ? !!(committed && committed.arming && committed.kept) : null, armed, stands: !!stands } : null;   // r10978: «the commit remembered» is the arm road's row only
        const askNF = !notFormed && law.armed && law.stands ? (!jp ? (lateOf(jp0) || 'no race popup page') : lateOf(sent) ? lateOf(sent) : !end ? 'the popup\'s ask never ended (8 s)' : null) : null;   // the ask's premises, read only where the law let it be sent
        out = { notFormed, askNF, law, opener, owedRoad, owedCall, door: door ? `${door.armed ? 'armed' : 'not armed'}${door.owed ? ', owed' : ''}: ${door.why || ''}` : null, cause, ...(notFormed || askNF ? { look } : {}), armLine, road: road ? (road.owed ? 'still owed' : road.late ? 'late' : road.threw ? 'threw' : road.outer === 1 && road.stale === 1 ? 'ran (a second put asked)' : JSON.stringify(road).slice(0, 80)) : 'none', lateMs, puts: mine.length, armPut: mine.some((x) => x.road === 'arm'), afterPut: mine.some((x) => x.road === 'after'), end: end ? end.v : null, ...(rep || {}) };
        if (jp) jp.close();
        pop.close();
      } finally {
        if (wt && onMsg) { try { wt.ws.off('message', onMsg); } catch { /* */ } }
        if (wt && send0) wt.ws.send = send0;   // r10966 R4: the wrapper put on the watch's socket is put back
        RACE_HOLD.on = false; for (const f of RACE_HOLD.wait.splice(0)) f(); await W.close();
      }
      return out;
    };
    const sayWhy = (name, x) => { if (x && (x.notFormed || x.askNF)) say(`THE RACE ${name} (a READING): the opener said «${x.opener || '-'}»; the arm's own journal line: ${x.armLine || 'none (the watch said nothing of this arm)'}; the watch saw ${JSON.stringify(x.look || null)}`); };
    const sayRoad = (x) => `the ${x.owedRoad || '-'} road (r10978), the owed call ${x.owedCall || '-'}; the door said «${x.door || '-'}»; the tab said «${x.cause}» while owed; the remembered commit's road: ${x.road}; ${x.lateMs !== undefined ? `the reach put the hook into the running document (late, ${x.lateMs === null ? 'age unknown' : x.lateMs + ' ms'})` : 'the document was hooked from its start'}; ${x.puts} reporter put(s) on the popup's frame (${[x.armPut ? 'the arm\'s reach' : '', x.afterPut ? 'after the arm' : ''].filter(Boolean).join(' and ') || 'none'})`;
    // r10966 R1 / R2: the law's rows judged by their own names; a NOT FORMED counted apart (never a green, never a red of the law)
    const judgeLaw = (name, x) => {
      if (x.law.road === 'arm') ok(x.law.kept, `B-23e3 THE RACE, ${name} (r10891, r10966 R1): the popup's commit, heard while its arm was owed, is REMEMBERED (keptOwed)`, x);
      ok(x.law.armed, `B-23e3 THE RACE, ${name} (r10891, r10966 R1, r10978 — the ${x.law.road} road): at the browser's answer the owed ${x.law.road === 'enable' ? 'enable goes on to the arm, and the tab is' : 'arm goes on to'} ARMED — never left unarmed`, x);
      if (x.law.armed) ok(x.law.stands, `B-23e3 THE RACE, ${name} (r10081, r10966 R1): the arm's reporter STANDS on the popup's document`, x);
    };
    const g = await raceRun('race-green', null);
    sayWhy('GREEN', g);
    if (!g || g.notFormed) sceneNotFormed('THE RACE GREEN (r10891)', (g && g.notFormed) || 'no reading');
    else {
      judgeLaw('GREEN', g);
      say(`B-23e3 THE RACE, GREEN, ITS ROAD (r10891): ${sayRoad(g)}`);
      if (g.askNF) sceneNotFormed('THE RACE GREEN\'s ask (r10853)', g.askNF);
      else if (g.law.armed && g.law.stands) ok(g.max === 1 && g.starts === 1, `B-23e3 THE RACE, GREEN (r10785, r10853): the product on the owed road — every event of the popup's ask is reported ONCE (${g.starts} start(s), ${g.events} event(s), the most reports of one event ${g.max})`, g);
    }
    const m = await raceRun('race-mark-cut', markCut);
    sayWhy('MEASURE', m);
    if (!m || m.notFormed) sceneNotFormed('THE RACE MEASURE (r10145)', (m && m.notFormed) || 'no reading');
    else {
      judgeLaw('MEASURE', m);
      say(`B-23e3 THE RACE, MEASURED (r10145, r10891): the mark at the put cut — ${m.askNF ? `its ask NOT FORMED: ${m.askNF}` : `${sayRoad(m)}; ${m.puts >= 2 ? (m.max >= 2 ? `Chrome made a SECOND named world: ${m.max} reports per event` : "Chrome REUSED the frame's named world: the reporter's own refusal of a second install kept ONE report per event") : `one put: r10145's question is not asked on this road (${m.max} report(s) per event)`}`}`);
    }
    say('B-23e3 THE RACE RED «the release: dropped at the bound» — RETIRED BY NAME (主开发 r10976): rows 2917 and 2918 are the release\'s own reading of that road on a real Chrome; its law is judged over the stand-in world (test-browser-passkey-first-doc)');
  }
} catch (e) { ok(false, 'the suite threw', String(e && e.stack)); }
WHO.say(ok);
sayEnd(theEnd(holdWorlds));
done();
