#!/usr/bin/env node
import { scratch, freePort, deadPort, CHROME_QUIET, withoutVendorKeys } from './scratch.mjs';   // FIRST (§113): the scratch import before any other
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 (主开发 r9490): THE ONE SCRUB of every hub and Chrome this suite starts
// THE VAULT's FOCUS PIN ON THE REAL KERNEL (the owner's word 2026-12-01; 主开发 r7052 / r7070; the contract
// int359/board/kernel-focus-pin/contract.md) — HEAVY, the integrator's BOX ROW only (r7070): never in a lane's gate, never on a test
// machine. Its fence, each a NAMED SKIP («SKIPPED: …», which the gate counts as a skip and never as a green, B-4829), never a pass and
// never a fallback run:
//   ① the kernel's binary BY ITS PATH ONLY: VIBESPACE_FOCUS_PIN_KERNEL = an absolute path to a regular, executable file (never PATH,
//     never a plugin's install folder, never a downloaded build, never a stock Chrome)
//   ② its browser-level session answers VibeSpace.getVersion within 2 s
//   ③ a first pin taken on the page's password field answers ok with a lease (a stock Chrome is refused by the pin's own answer)
//   ④ the page's bytes are the copy this suite pins (scripts/fixtures/vault-focus-pin-fixture.html, the kernel side's test page)
// The browser: a fresh profile under this suite's own scratch root (removed at its end); headless; no extension; the tree's quiet set
// (scratch.mjs CHROME_QUIET: no background network, no sync, its names rule); a proxy at a closed port; started by this suite and ended by its
// own handle (scripts/lib/ends-by-identity.mjs endChild), nothing else signalled. The page is served from 127.0.0.1 (the fill's
// secure-origin rule admits a local host). The value is made at run time and only typed.
// THE ONE --no-sandbox (主开发 r7152, from the kernel side): an unpacked build with no setuid sandbox helper does not start without it
// (no debugging port, so the row would be a skip and no reading). It is right for THIS launch only, never the product's and never a
// launcher's default: the page is this suite's own pinned page from the loopback, every other road goes to a proxy at a closed port,
// the profile is a scratch one removed at the end, no real site is ever opened, and the binary is taken by its path only.
// THE LEGS (law 6): the REAL fillVaultElement with the pin's seam (as src/server/browser-dialogs.js builds it): the value typed and read
// back while the page's own observers ADD NO RECORD across the fill and the suite's own watch records none — RED: today's road (no
// seam) on the same page adds records to both. THE DIFFERENCE, NOT THE COUNT (主开发 r7356, the first real row, box row 2032): the
// page's whole-document observer starts while the parser is still at its script, so the line break before the body's end tag is ONE
// child record at load, before any call of the fill; each leg reads the page's counts right before its fill and after it, and SAYS
// the counts it found before (a page that one day starts at another number is seen); the page stays the kernel side's bytes. THE
// SUITE's OWN WATCH (r7354 (2)): an observer over the whole document in the suite's own isolated world (no node, attribute or global
// of the page's world), started right before each fill; every record it saw is printed at a red (type, attribute, target, added and
// removed counts). A focus
// moved by the page between the pin and the insert: nothing typed, no input event, the release's moved-focus refusal; after each fill
// the pin is let go (a new pin on the same node is taken at once). A field inside a same-process frame is NOT READ here (the page's
// frame holds a focus thief, not a field the vault fills).
// r7375 (4), the FULL round's follow: the field turned from a secret field to a text field between the pin and the insert — the
// contract («a control that was a password field still is one») refuses the insert: nothing typed, no input event; and each of the two
// page acts has a RED CONTROL of its own: the same act with NO pin taken (a seam that answers ok without asking the kernel — the pinned
// arming's no-writes road) lets the insert LAND (an input event). After each exit the pin is let go (a new pin on the node at once).
// r7403 (2): ITS FAST TWIN — the setup (the counts, the seams, the act, the fill's options) lives in scripts/lib/focus-pin-kernel-setup.mjs;
// scripts/test-vault-focus-pin.mjs §10 walks it on the stand-in kernel in every lane's gate and reads the page's fields from its bytes.
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
import { launchChrome } from './cdp-page-target.mjs';
import { endChild } from './lib/ends-by-identity.mjs';
import { COUNTS, seamOver, noPinSeam, actAt as actOver, fillOptions } from './lib/focus-pin-kernel-setup.mjs';   // r7403 (2): the setup its fast twin walks
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WebSocket = require(path.join(REPO, 'node_modules/ws'));

const KERNEL_ENV = 'VIBESPACE_FOCUS_PIN_KERNEL';
const FIXTURE = path.join(REPO, 'scripts/fixtures/vault-focus-pin-fixture.html');
const FIXTURE_SHA256 = '9cb5dc3b293a3bd304252dadf8b263c8aa23425d6e575b14a4ae37224bcad828';
let pass = 0, fail = 0;
const ok = (c, n, e) => { if (typeof n !== 'string') throw new TypeError(`ok(cond, name): the name is a ${typeof n} — the arguments are swapped`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (e !== undefined ? '\n    ' + (typeof e === 'string' ? e : JSON.stringify(e)).slice(0, 700) : '')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let child = null, server = null, ROOT = null;
const cleanup = () => { try { if (child) endChild(child, 'SIGKILL'); } catch { } try { server && server.close(); } catch { } try { if (ROOT) fs.rmSync(ROOT, { recursive: true, force: true }); } catch { } };
const skip = (why) => { console.log(`SKIPPED: ${why} — nothing judged (the vault's focus pin on the real kernel is the integrator's box row)`); cleanup(); process.exit(0); };

// ① the kernel by its path only
const KERNEL = String(process.env[KERNEL_ENV] || '');
if (!KERNEL) skip(`no kernel path (${KERNEL_ENV} is not set)`);
if (!path.isAbsolute(KERNEL)) skip(`the kernel path is not absolute (${KERNEL_ENV})`);
let st = null; try { st = fs.statSync(KERNEL); } catch { st = null; }
if (!st || !st.isFile()) skip(`the kernel path is not a regular file (${KERNEL_ENV})`);
try { fs.accessSync(KERNEL, fs.constants.X_OK); } catch { skip(`the kernel path is not executable (${KERNEL_ENV})`); }
// ④ the page is the pinned copy
const PAGE = fs.readFileSync(FIXTURE);
if (crypto.createHash('sha256').update(PAGE).digest('hex') !== FIXTURE_SHA256) skip('the kernel side\'s test page differs from the copy this suite pins');

const LF = require(path.join(REPO, 'src/server/browser-login-fill.js'));
const ENG = require(path.join(REPO, 'src/browser-engines.js'));
ROOT = scratch('vfp-kernel');
fs.mkdirSync(ROOT, { recursive: true });
// B-1279 (主开发 r10130's form): the Chrome's temp folder under a base MINTED here and declared ONCE — ROOT is a «let» assigned above, and
// the scrub judge follows a folder to ONE declaration it is not reassigned after
const VFP_TMP = fs.mkdtempSync(path.join(ROOT, 'tmp-'));
const PROFILE = path.join(ROOT, 'profile');
const VALUE = 'Kfp#' + crypto.randomBytes(6).toString('hex');

// the page, from the loopback only
// B-33da (主开发 r8277 line 2): a code split into SIX BOXES of one character (the page spreads what the one insert hands its first box,
// moves the focus along, and says what it would send) — the measure's own page, served beside the kernel side's fixture
const SPLIT6 = `<!doctype html><html><head><meta charset="utf-8"><title>six boxes</title></head><body><form onsubmit="return false">${Array.from({ length: 6 }, (_, i) => `<input class="b" id="b${i}" type="tel" inputmode="numeric" maxlength="1"${i === 0 ? ' autocomplete="one-time-code"' : ''}>`).join('')}</form>
<script>const B = [...document.querySelectorAll('input.b')]; window.__sent = null; window.__inputs = 0; for (const k of ['beforeinput', 'input']) document.addEventListener(k, () => { window.__inputs++; }, true);
const after = () => { const n = B.find((x) => !x.value); if (n) { n.focus(); return; } B[5].focus(); if (window.__sent === null) window.__sent = B.map((x) => x.value).join(''); };
B.forEach((b, i) => { b.addEventListener('beforeinput', (e) => { const d = String((e && e.data) || ''); if (d.length > 1) { e.preventDefault(); [...d].slice(0, 6 - i).forEach((ch, k) => { B[i + k].value = ch; }); after(); } }); b.addEventListener('input', () => { if (b.value.length === 1) after(); }); });
window.__split6 = true;</script></body></html>`;
server = http.createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(String(req.url || '').startsWith('/split6') ? SPLIT6 : PAGE); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;
const CDP = await freePort(), CLOSED = await deadPort();
child = launchChrome(KERNEL, ['--headless=new', '--no-sandbox', ...CHROME_QUIET, '--password-store=basic', '--disable-extensions', `--user-data-dir=${PROFILE}`,   // §47c/d: the quiet set carries the names rule
  `--remote-debugging-port=${CDP}`, `--proxy-server=127.0.0.1:${CLOSED}`, 'about:blank'],
  { stdio: ['ignore', 'ignore', 'pipe'], detached: true, env: { ...driverEnv(withoutVendorKeys(Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('AGENT_BROWSER_') && !k.startsWith('VIBESPACE_') && k !== 'WAYLAND_DISPLAY'))), { roots: [ROOT], tmp: VFP_TMP }), HOME: ROOT, XDG_RUNTIME_DIR: ROOT, DISPLAY: '', DBUS_SESSION_BUS_ADDRESS: '' } });   // B-1279 (主开发 r9490): through the one scrub
let version = null;
const ended = () => child.exitCode !== null || child.signalCode !== null;
// r8455 (B-33da row two, box row 2366): the port is waited for BY THE FACT up to 60 s — a 15 s bound on a 500 MB program read cold is the
// machine's speed in disguise (the kernel's own word: 8 to 20 s cold, 0.4 s warm); each ask bounded at 2 s; the time to the port said
const KERNEL_UP_WAIT_MS = 60000, t0 = typeof child.spawnedAt === 'number' ? child.spawnedAt : Date.now();
while (!version && !ended() && Date.now() - t0 < KERNEL_UP_WAIT_MS) { try { version = await (await fetch(`http://127.0.0.1:${CDP}/json/version`, { signal: AbortSignal.timeout(2000) })).json(); } catch { await sleep(100); } }
if (version && version.webSocketDebuggerUrl) console.log(`  · the kernel's port after ${Date.now() - t0} ms`);
if (!version || !version.webSocketDebuggerUrl) {   // r7152: a start that fails places itself — the browser's own last error lines, kept by the launcher
  if (ended() && child.stderr && !child.stderr.destroyed) await new Promise((r) => { const t = setTimeout(r, 500); child.stderr.once('close', () => { clearTimeout(t); r(); }); });
  const how = child.exitCode !== null ? `it ended with code ${child.exitCode}` : child.signalCode !== null ? `it ended by ${child.signalCode}` : version ? 'its port answered with no browser session address' : `it still runs after ${KERNEL_UP_WAIT_MS / 1000} s`;
  if (!version && !ended()) console.log(`  NOT FORMED: the kernel did not open its port in ${KERNEL_UP_WAIT_MS / 1000} s`);   // r8455: its own line
  const last = child.lastLines(8);
  for (const l of last) console.log(`  · the browser's last error line: ${l}`);
  skip(`the kernel did not open its debugging port (${how}; ${last.length ? `its last ${last.length} error line(s) above` : 'it wrote no error line'})`);
}
const ws = new WebSocket(version.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
await new Promise((r, e) => { ws.on('open', r); ws.on('error', e); });
let seq = 0; const pend = new Map();
ws.on('message', (d) => { const m = JSON.parse(String(d)); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}, sessionId = undefined, ms = 5000) => new Promise((resolve) => { const id = ++seq; const t = setTimeout(() => { if (pend.delete(id)) resolve({ timeout: true }); }, ms); pend.set(id, (m) => { clearTimeout(t); resolve(m); }); ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) })); });
// ② the browser-level session answers the kernel's own hello
const hello = await send('VibeSpace.getVersion', {}, undefined, 2000);
if (!hello || hello.timeout || hello.error || !hello.result) skip('the browser-level session does not answer VibeSpace.getVersion within 2 s');

/** a fresh tab on the page, attached (flattened) → {targetId, sid, ev(expr)} */
async function freshPage() {
  const ct = await send('Target.createTarget', { url: ORIGIN + '/' });
  const targetId = ct && ct.result && ct.result.targetId;
  const at = await send('Target.attachToTarget', { targetId, flatten: true });
  const sid = at && at.result && at.result.sessionId;
  await send('Runtime.enable', {}, sid); await send('Page.enable', {}, sid); await send('DOM.enable', {}, sid);
  const ev = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sid); return r && r.result && r.result.result ? r.result.result.value : undefined; };
  for (let i = 0; i < 100; i++) { if (await ev('document.readyState === "complete" && !!window.__ev')) break; await sleep(50); }
  return { targetId, sid, ev };
}
const nodeIdOf = async (pg, sel) => { const d = await send('DOM.getDocument', {}, pg.sid); const q = await send('DOM.querySelector', { nodeId: d.result.root.nodeId, selector: sel }, pg.sid); const dn = await send('DOM.describeNode', { nodeId: q.result.nodeId }, pg.sid); return dn.result.node.backendNodeId; };
const seamOf = (said) => seamOver(send, ENG, said);
/** r7354 (2) / r7356: the suite's OWN watch, started right before a fill, and the page's own counts at that moment → { before, seen() } */
async function watchOf(pg) {
  const ft = await send('Page.getFrameTree', {}, pg.sid);
  const frameId = ft && ft.result && ft.result.frameTree && ft.result.frameTree.frame ? ft.result.frameTree.frame.id : '';
  const w = frameId ? await send('Page.createIsolatedWorld', { frameId, worldName: 'vfp-kernel-watch', grantUniveralAccess: false }, pg.sid) : null;
  const ctx = w && w.result ? w.result.executionContextId : 0;
  const inWorld = async (expression) => { const r = await send('Runtime.evaluate', { expression, contextId: ctx, returnByValue: true, awaitPromise: true }, pg.sid); return r && r.result && r.result.result ? r.result.result.value : undefined; };
  const started = ctx ? await inWorld(`(() => {
    const name = (n) => !n ? '?' : n.nodeType === 1 ? n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') : n.nodeName;
    const seen = window.vfpWatchSeen = [];
    new MutationObserver((list) => { for (const m of list) seen.push(m.type + (m.attributeName ? ' ' + m.attributeName : '') + ' @' + name(m.target) + ' +' + m.addedNodes.length + ' -' + m.removedNodes.length); })
      .observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
    return true;
  })()`) : false;
  if (started !== true) throw new Error('the suite\'s own watch did not start (its isolated world was not made)');
  const b = await pg.ev(COUNTS);
  return {
    before: { dom: b.dom, frame: b.frame, untrusted: b.untrusted, inputs: b.inputs },
    seen: async () => { const s = await inWorld('window.vfpWatchSeen.slice()'); return Array.isArray(s) ? s : ['(the watch could not be read)']; },
  };
}
const actAt = (pg, expression) => actOver(send, pg.sid, expression);
/** a new pin on the field, let go at once → the take's verdict (the fill's pin was let go when it answers ok) */
const pinAgain = async (pg) => { const a = ENG.vaultFocusPinAnswer(await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: true, targetId: pg.targetId, backendNodeId: await nodeIdOf(pg, '#pw1'), ttlMs: 1000 })); if (a.ok) await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId: a.leaseId }); return a; };
const fill = (pg, { seam, guard }) => LF.fillVaultElement(fillOptions({ send, sid: pg.sid, targetId: pg.targetId, origin: ORIGIN, value: VALUE, seam, guard }));

try {
  // ③ the first pin answers ok with a lease
  const p0 = await freshPage();
  const first = ENG.vaultFocusPinAnswer(await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: true, targetId: p0.targetId, backendNodeId: await nodeIdOf(p0, '#pw1'), ttlMs: 1000 }));
  if (!first.ok) skip(`the kernel does not pin (${first.code})`);
  await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId: first.leaseId });

  console.log('law 6: what the page observes under the pin');
  const p1 = await freshPage();
  const said = [];
  const w1 = await watchOf(p1);
  const r1 = await fill(p1, { seam: seamOf(said) });
  const seen1 = await p1.ev(COUNTS), own1 = await w1.seen();
  const add1 = { dom: seen1.dom - w1.before.dom, frame: seen1.frame - w1.before.frame, untrusted: seen1.untrusted - w1.before.untrusted, inputs: seen1.inputs - w1.before.inputs };
  console.log(`  · the page's own counts right before the pinned fill: ${JSON.stringify(w1.before)}; the suite's own watch saw ${own1.length} record(s) over it`);
  ok(r1 && r1.ok === true && seen1.value === VALUE && add1.dom === 0 && add1.frame === 0 && add1.untrusted === 0 && own1.length === 0 && said.length === 0,
    'a pinned fill: the value typed and read back while the page\'s own observers ADD NO RECORD across the fill and the suite\'s own watch records none (no attribute, no style, no child, no frame touched)', { r1: r1 && { ok: r1.ok, code: r1.code }, before: w1.before, added: add1, own: own1, said });
  const again = ENG.vaultFocusPinAnswer(await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: true, targetId: p1.targetId, backendNodeId: await nodeIdOf(p1, '#pw1'), ttlMs: 1000 }));
  ok(again.ok === true, 'the pin was let go after the fill: a new pin on the same node is taken at once', again);
  if (again.ok) await send(ENG.VAULT_FOCUS_PIN_COMMAND, { pinned: false, leaseId: again.leaseId });
  const p2 = await freshPage();
  const w2 = await watchOf(p2);
  const r2 = await fill(p2, { seam: null });
  const seen2 = await p2.ev(COUNTS), own2 = await w2.seen();
  const add2 = { dom: seen2.dom - w2.before.dom, frame: seen2.frame - w2.before.frame };
  console.log(`  · the page's own counts right before today's fill: ${JSON.stringify(w2.before)}; the suite's own watch saw ${own2.length} record(s) over it`);
  ok(r2 && r2.ok === true && add2.dom > 0 && add2.frame > 0 && own2.length > 0, 'RED control: today\'s road (no seam) on the same page ADDS its writes to the page\'s own observers (their count at load not counted) and to the suite\'s own watch (the leg above bites)', { r2: r2 && { ok: r2.ok, code: r2.code }, before: w2.before, added: add2, own: own2.slice(0, 12) });

  console.log('a focus moved by the page between the pin and the insert');
  const p3 = await freshPage();
  const inputsBefore = await p3.ev('window.__ev.inputTypes.length');
  const steal = (info) => { if (info && info.stage === 'before-insert') send('Runtime.evaluate', { expression: 'document.getElementById("i1").focus()' }, p3.sid); return { ok: true }; };
  const r3 = await fill(p3, { seam: seamOf([]), guard: steal });
  const seen3 = await p3.ev('({ pw: document.getElementById("pw1").value, i1: document.getElementById("i1").value, inputs: window.__ev.inputTypes.length })');
  ok(r3 && r3.ok === false && r3.code === 'login_form_changed' && /focus moved away/.test(r3.error || '') && r3.insUncertain === false && seen3.pw === '' && seen3.i1 === '' && seen3.inputs === inputsBefore,
    'the insert answered focus_moved: nothing typed anywhere, no input event, the release\'s moved-focus refusal', { r3: r3 && { ok: r3.ok, code: r3.code, error: r3.error }, seen3, inputsBefore });
  const again3 = await pinAgain(p3);
  ok(again3.ok === true, 'the pin was let go after the moved-focus exit: a new pin on the same node is taken at once', again3);
  const p3r = await freshPage();
  const before3r = await p3r.ev('window.__ev.inputTypes.length');
  const r3r = await fill(p3r, { seam: noPinSeam([]), guard: actAt(p3r, 'document.getElementById("i1").focus()') });
  const seen3r = await p3r.ev('({ i1: document.getElementById("i1").value, inputs: window.__ev.inputTypes.length })');
  ok(seen3r.inputs > before3r, 'RED control: the same steal with NO pin taken (the pinned arming, no writes) lets the insert LAND in the thief — an input event (the leg above bites)', { r3r: r3r && { ok: r3r.ok, code: r3r.code }, seen3r, before3r });

  console.log('the field turned from a secret field to a text field between the pin and the insert (r7375 (4))');
  const p4 = await freshPage();
  const before4 = await p4.ev('window.__ev.inputTypes.length');
  const r4 = await fill(p4, { seam: seamOf([]), guard: actAt(p4, 'document.getElementById("pw1").type = "text"') });
  const seen4 = await p4.ev('({ pw: document.getElementById("pw1").value, type: document.getElementById("pw1").type, inputs: window.__ev.inputTypes.length })');
  ok(r4 && r4.ok === false && r4.code === 'login_form_changed' && /focus moved away/.test(r4.error || '') && r4.insUncertain === false && seen4.type === 'text' && seen4.pw === '' && seen4.inputs === before4,
    'the contract («a control that was a password field still is one»): the insert refused focus_moved — nothing typed, no input event, the fill refused certain', { r4: r4 && { ok: r4.ok, code: r4.code, error: r4.error, insUncertain: r4.insUncertain }, seen4, before4 });
  const again4 = await pinAgain(p4);
  ok(again4.ok === true, 'the pin was let go after that exit: a new pin on the same node is taken at once', again4);
  const p4r = await freshPage();
  const before4r = await p4r.ev('window.__ev.inputTypes.length');
  const r4r = await fill(p4r, { seam: noPinSeam([]), guard: actAt(p4r, 'document.getElementById("pw1").type = "text"') });
  const seen4r = await p4r.ev('({ type: document.getElementById("pw1").type, inputs: window.__ev.inputTypes.length })');
  ok(seen4r.inputs > before4r, 'RED control: the same switch with NO pin taken lets the insert LAND in the field, now plain text — an input event (the leg above bites)', { r4r: r4r && { ok: r4r.ok, code: r4r.code }, seen4r, before4r });
  // B-33da (主开发 r8277 line 2): THE SIX-BOX PAGE under the REAL kernel's pin — A MEASURE: the pinned ONE insert into the first box and what
  // it leaves (the fill's answer, the boxes, the focus, what the page would send), said whole; the page NOT FORMED is said by name
  console.log('B-33da: a code split into six boxes, under the pin (a measure)');
  {
    const ct6 = await send('Target.createTarget', { url: ORIGIN + '/split6' });
    const tid6 = ct6 && ct6.result && ct6.result.targetId;
    const at6 = tid6 ? await send('Target.attachToTarget', { targetId: tid6, flatten: true }) : null;
    const sid6 = at6 && at6.result && at6.result.sessionId;
    const ev6 = async (expression) => { const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }, sid6); return r && r.result && r.result.result ? r.result.result.value : undefined; };
    let formed6 = false;
    if (sid6) { await send('Runtime.enable', {}, sid6); await send('Page.enable', {}, sid6); await send('DOM.enable', {}, sid6); for (let i = 0; i < 100 && !formed6; i++) { formed6 = (await ev6('document.readyState === "complete" && window.__split6 === true && document.querySelectorAll("input.b").length === 6')) === true; if (!formed6) await sleep(50); } }
    if (!formed6) console.log(`  NOT FORMED — the six-box page did not form on the real kernel (${!tid6 ? 'no tab' : !sid6 ? 'no session' : 'its six boxes never stood'}): no measure was taken`);   // r8303 (c): a line of its own
    ok(formed6, 'B-33da measure: the six-box page formed on the real kernel', { tid6: !!tid6, sid6: !!sid6 });
    if (formed6) {
      const said6 = [], CODE6 = '482913';
      const r6 = await LF.fillVaultElement({ ...fillOptions({ send, sid: sid6, targetId: tid6, origin: ORIGIN, value: CODE6, seam: seamOf(said6) }), target: '#b0', slot: 'otp', trackedUrl: ORIGIN + '/split6' });
      const seen6 = await ev6('({ boxes: [...document.querySelectorAll("input.b")].map((b) => b.value).join(""), active: document.activeElement ? document.activeElement.id || document.activeElement.tagName : null, sent: window.__sent, inputs: window.__inputs })');
      console.log(`  · THE MEASURE: the fill answered ${JSON.stringify({ ok: r6 && r6.ok, code: r6 && r6.code, why: r6 && r6.why })}; the boxes hold «${seen6 && seen6.boxes}», the focus on ${seen6 && seen6.active}, the page would send «${seen6 && seen6.sent}»; the page counted ${seen6 && seen6.inputs} input event(s) under the pin (the witness, as the page gives it); the pin said ${JSON.stringify(said6)}`);
      ok(!!r6 && (r6.ok === true || r6.code === 'login_fill_unconfirmed') && !/wiped and refused/.test(String((r6 && r6.error) || '')),
        'B-33da under the pin: the ONE insert lands in the first box and the page spreads it — the fill answers «filled» (the group holds the code) or «typed, not confirmed», never «wiped and refused»', { r6: r6 && { ok: r6.ok, code: r6.code, why: r6.why }, seen6 });
    }
    if (tid6) { try { await send('Target.closeTarget', { targetId: tid6 }); } catch { } }
  }
  console.log('  · a field inside a same-process frame: NOT READ here (the page\'s frame holds a focus thief, not a field the vault fills)');
} finally {
  try { ws.close(); } catch { }
  cleanup();
}
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
