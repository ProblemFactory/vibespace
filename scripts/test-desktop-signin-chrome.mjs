#!/usr/bin/env node
// lane desktop-vnc-remember HEAVY (owner 2026-10-19 「现在远程桌面密码能保留了吧 就存到 vault 里？」): a paired Windows machine's
// desktop sign-in REMEMBERED, end to end in headless Chrome (zh, then ja). The machine is scripts/fake-vnc-machine.mjs — a VNC
// server that CHECKS the password with noVNC's own DES — reached through a stand-in agent's tcpForward; the hub half is the
// REAL vault engine (set up, unlocked), integration store, access layer, routes and the ONE picture bridge (its RFB relay +
// src/server/rfb-signin.js); the page is the real src/lib/machine-desktop.js + vnc-view.js with the BUILT public/novnc.js:
//   ① the window asks: 「…VibeSpace 不会保存。」, the tick 「记住这台机器的登录」 unticked; ticked ⇒ the sentence says it is sealed
//      in the vault; the password typed ⇒ 已连接 ⇒ the toast 「已记住…」; the hub's row kept · auto; integrations.json holds
//      its ciphertext, never the password                                                          signin-ticked.png
//   ② closed and reopened: NO dialog — 已连接 by itself; the machine took the HUB's answer (the page typed nothing)
//   ③ the password changed on the machine: reopened ⇒ the dialog says 「上次记住的密码不对，请重输」 with the tick ON; the new
//      password typed ⇒ 已连接 + 「已记住」 ⇒ the next window connects by itself again                    signin-refused.png
//   ④ the vault LOCKED: reopened ⇒ the dialog says 「保险库已锁定——先解锁后可自动登录」 (the two facts on their own line), no tick; typed ⇒ 已连接; nothing
//      stored (integrations.json byte-identical); unlocked ⇒ by itself again                           signin-locked.png
//   ⑤ the machine's dialog shows 「忘掉登录」 (only while one is kept); pressed ⇒ 「已忘掉…」, the button gone, the next window
//      asks again with no tick on                                                                   machine-dialog.png
//   ⑥ the line 「已记住桌面登录…」 of the machine's «…» on Manage agents (src/lib/machine-signin-chip.js, the real menu and style.css): one line
//      inside it, its title says where it is sealed and where to forget it; none when nothing is kept     machines-chip.png
//   ⑦ ja: the dialog's words (「このマシンのサインインを記憶する」 and the sealed sentence)
//   ⑧ RED CONTROL: a relay that ignores the remembered sign-in (a patched copy) ⇒ ②'s window ASKS — the leg can fail
//   B-e16b (lane nl-mounts, 主开发 r7231 — the owner's report: a Mac's remembered sign-in was never used, and the page still promised it):
//   ⑨ a CURRENT Mac (a 512-byte key) whose remembered sign-in the hub could not use THIS time (its first answer's values bad):
//      the dialog SAYS so (「VibeSpace 这次无法使用记住的登录：…请手动登录。」), the tick ON; the name + password typed ⇒ 已连接;
//      the NEXT window connects BY ITSELF — the hub's 512-byte handshake (the owner's case)              signin-unusable.png
//   ⑩ a Mac past the bound: the dialog says it could not be used AND why there is no tick (one sentence, never a greyed box);
//      the same link's next window is not tried (ONE connection); the Machines chip 「已记住桌面登录，但在此用不了…」  signin-cannot.png
//   ⑪ ja: the same two sentences
//   ⑬ B-e16b's follow: a hub layer whose marks file is TORN (not read): the remembered sign-in is NOT sent by itself (one plain
//      connection), the dialog says «VibeSpace is not using the remembered sign-in for now…», the chip makes no promise — zh + en
//   ⑫ RED: the page built from a copy of the dialog without those two lines ⇒ the dialog says NOTHING of it (the release's silence)
// PNGs when `--shots <dir>`.
import fs from 'node:fs';
import net from 'node:net';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePort, scratch, ONBOARDED_SOURCE, CHROME_STORE, CHROME_QUIET } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { fakeVncMachine, modpPrime } from './fake-vnc-machine.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
import { driverEnv } from './lib/keeper-record-ends.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): THE ONE SCRUB of this suite's hub and browser starts
import { holdGroup, endGroup } from './lib/ends-by-identity.mjs';   // B-a2fc slice C (主开发 r15370): a GROUP is ended by the record taken at its spawn, never by a number
import { scratchDir as scrubTmpOf } from './scratch.mjs';   // B-1279 second slice (主开发 r10926, lane lg-vault-file): the starts' own temp folder
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
// B-1279 second slice (主开发 r10926, lane lg-vault-file): THE STARTS' OWN TEMP FOLDER — the scrub drops the run's TMPDIR (the kit's private /tmp folder lies under no root a start
// names), so every hub and browser start is handed this suite's own folder (0700, removed with it)
const SCRUB_TMP = scrubTmpOf('stmp-desktop-signin-chrome'); fs.chmodSync(SCRUB_TMP, 0o700);
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const CHROME = ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find((p) => fs.existsSync(p));
if (!CHROME) { console.log('SKIP: no chrome/chromium'); process.exit(0); }
const NOVNC = path.join(REPO, 'public/novnc.js');
const SHOTS = (() => { const i = process.argv.indexOf('--shots'); return i > 0 ? process.argv[i + 1] : process.env.VS_UI_SHOTS_DIR ? path.join(process.env.VS_UI_SHOTS_DIR, 'desktop-signin-chrome') : null; })();   // the kit's shots run hands its folder (主开发 r7094 / r7403)
let pass = 0, fail = 0;
const ok = (c, msg, detail) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (detail !== undefined ? '\n      ' + JSON.stringify(detail).slice(0, 900) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
if (!fs.existsSync(NOVNC)) { ok(false, 'public/novnc.js exists (npm run build first)'); process.exit(1); }
const MUT = mutantCopies('dsc', REPO);

const root = scratch('dsc');
fs.mkdirSync(root, { recursive: true });
let chrome = null, chromeHeld = null, srv = null;
const machines = [];
// the end's answer is READ: an end not sent is a red by name (B-a2fc slice C)
const endHeld = (rec, what) => { const r = endGroup(rec); if (!r.ok) ok(false, `END NOT SENT: SIGKILL to the group of ${what} — ${r.why}`, r); return r; };
const cleanup = () => {
  if (chrome) { chrome = null; endHeld(chromeHeld, 'the browser'); }   // once: the exit's own cleanup finds it ended
  try { srv && srv.close(); } catch { /* gone */ }
  for (const m of machines) { try { m.close(); } catch { /* gone */ } }
  try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* best effort */ }
};
process.on('exit', cleanup);
for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(143); });

const PW = 'Vn' + crypto.randomBytes(2).toString('hex') + '!', PW2 = 'Wq' + crypto.randomBytes(2).toString('hex') + '#';
const HOST = 'win-a';
const mWin = await fakeVncMachine({ mode: 'vnc', password: PW, name: 'WIN-DESK1' });
machines.push(mWin);
const dm = {
  status: () => ({ connected: true, info: { platform: 'win32', capabilities: [] } }),
  desktopServe: async () => ({ ok: false, code: 'unused', error: 'this stand-in runs no desktop-serve op' }),
  tcpForward: async () => {
    const s = net.connect(mWin.port, '127.0.0.1');
    await new Promise((r, j) => { s.once('connect', r); s.once('error', j); });
    const h = { onData: null, onClose: null, write: (b) => s.write(b), close: () => s.destroy() };
    s.on('data', (b) => h.onData && h.onData(b)); s.on('close', () => h.onClose && h.onClose()); s.on('error', () => { });
    return h;
  },
};
// B-e16b: two Macs — a current one (512 B) whose FIRST ARD answer carries values no sign-in can use (the hub's own try), and one
// whose key length is past the hub's bound (1025 B, and nothing more)
const P512 = modpPrime('modp16');
const EVEN512 = Buffer.from(P512); EVEN512[EVEN512.length - 1] &= 0xfe;
const MAC5 = 'mac-5', MACX = 'mac-x', MACU = 'user ü', PWA = 'Ma' + crypto.randomBytes(4).toString('hex') + 'c-ü';
const mMac5 = await fakeVncMachine({ mode: 'ard', username: MACU, password: PWA, name: 'MAC-512', ardPrime: P512, ardRaw: { generator: Buffer.from([0, 2]), prime: EVEN512, serverKey: Buffer.alloc(512, 7) }, ardRawCount: 1 });
const mMacX = await fakeVncMachine({ mode: 'ard', username: MACU, password: PWA, name: 'MAC-PAST', ardRaw: { header: Buffer.from([0, 2, 4, 1]) } });
machines.push(mMac5, mMacX);
const dmFor = (m, platform) => ({ ...dm, status: () => ({ connected: true, info: { platform, capabilities: [] } }), tcpForward: async () => {
  const s = net.connect(m.port, '127.0.0.1');
  await new Promise((r, j) => { s.once('connect', r); s.once('error', j); });
  const h = { onData: null, onClose: null, write: (b) => s.write(b), close: () => s.destroy() };
  s.on('data', (b) => h.onData && h.onData(b)); s.on('close', () => h.onClose && h.onClose()); s.on('error', () => { });
  return h;
} });
const DMS = { [HOST]: dm, [MAC5]: dmFor(mMac5, 'darwin'), [MACX]: dmFor(mMacX, 'darwin') };
const NAMES = { [HOST]: 'WIN-DESK1', [MAC5]: 'MAC-512', [MACX]: 'MAC-PAST' };
const hosts = { deviceBounded: async (id) => DMS[id], connectedDevice: (id) => DMS[id] || null, get: (id) => (DMS[id] ? { id, name: NAMES[id], transport: 'dial' } : null), isLocal: (id) => !id || id === 'local', list: () => Object.keys(DMS).map((id) => ({ id, name: NAMES[id], transport: 'dial' })), linkState: () => 'online' };

// ── the hub: the vault (set up, unlocked) → the store → the access layer → the bridge + routes ──
const quiet = { log() { }, warn() { }, error() { }, info() { } };
const dataDir = path.join(root, 'hub-data'); fs.mkdirSync(dataDir, { recursive: true });
const VE = require(path.join(REPO, 'src/server/vault-engine.js'));
const VAULT_PW = 'vault-' + crypto.randomBytes(6).toString('hex');
const eng = VE.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
const su = await eng.setup(VAULT_PW);
const store = require(path.join(REPO, 'src/server/integration-store.js')).create({ dataDir, env: {}, broadcast: () => { }, log: quiet });
const access = require(path.join(REPO, 'src/server/desktop-access.js')).create({ hosts, install: false, tmpBase: root, integrations: store, log: quiet, probeMs: 3000 });
const DS = require(path.join(REPO, 'src/server/desktop-stream.js')), { probeProto } = require(path.join(REPO, 'src/plugins.js'));
const mkBridge = (D) => D.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => access.machineDesktopTarget(id), forwardPicture: (h, p) => access.forwardPicture(h, p) });
let bridge = mkBridge(DS);
// ⑧'s copy: the relay with the remembered sign-in never handed over
const relaySrc = fs.readFileSync(path.join(REPO, 'src/server/stream-relay-rfb.js'), 'utf8');
const HAND = '  return (a) => bridgeRfb(a.ws, a.id, a.at, a.viewerId, a.req, a.signIn || null);\n';
const blindRelay = MUT.write('src/server/stream-relay-rfb.js', editAnchor(relaySrc, HAND, HAND.replace('a.signIn || null', 'null'), "src/server/stream-relay-rfb.js"), 'blind');
const blindRegs = MUT.write('src/server/stream-relays.js', fs.readFileSync(path.join(REPO, 'src/server/stream-relays.js'), 'utf8').replace("require('./stream-relay-rfb.js')", `require(${JSON.stringify(blindRelay)})`), 'blind');
const DSblind = MUT.load('src/server/desktop-stream.js', fs.readFileSync(path.join(REPO, 'src/server/desktop-stream.js'), 'utf8').replace("require('./stream-relays.js')", `require(${JSON.stringify(blindRegs)})`), 'blind');
ok(gateOf(relaySrc.includes(HAND)) && gateOf(su) && verdictOf(su.ok), 'the vault is set up; ⑧\'s blind relay copy is built from the hand-over line');
const express = require(path.join(REPO, 'node_modules/express'));
const R = require(path.join(REPO, 'src/routes/desktop-apps.js'));
R.setup({ access, stream: bridge, vnc: { status: async () => ({ available: true, running: false }) } });
const esbuild = require(path.join(REPO, 'node_modules/esbuild'));
const entry = `import { openMachineDesktop, showMachineDesktopDialog } from ${JSON.stringify(path.join(REPO, 'src/lib/machine-desktop.js'))};
import { signinWords } from ${JSON.stringify(path.join(REPO, 'src/lib/machine-signin-chip.js'))};
import { showContextMenu } from ${JSON.stringify(path.join(REPO, 'src/lib/utils.js'))};
let n = 0;
const wm = { windows: new Map(), revealWindow() {},
  createWindow({ title, type }) {
    const id = 'w' + (++n); const el = document.createElement('div'); el.className = 'vs-win'; el.dataset.type = type;
    el.style.cssText = 'position:fixed;left:30px;top:70px;width:900px;height:560px;display:flex;flex-direction:column;background:var(--bg-window);border:1px solid var(--border);z-index:5';
    const bar = document.createElement('div'); bar.className = 'vs-win-title'; bar.textContent = title;
    const content = document.createElement('div'); content.style.cssText = 'flex:1 1 auto;min-height:0;position:relative;display:flex;flex-direction:column';
    el.append(bar, content); document.body.append(el);
    const w = { id, element: el, content, title, type }; wm.windows.set(id, w); return w; },
  closeWindow(id) { const w = wm.windows.get(id); if (!w) return; wm.windows.delete(id); w.onClose && w.onClose(); w.element.remove(); },
};
const app = { wm, _hideWelcome() {}, ws: { onGlobal() { return () => {}; } }, openDesktopApp() {} };
const M = { hostId: ${JSON.stringify(HOST)}, label: 'WIN-DESK1', setup: 'win32', code: 'desktop_ready', auth: 'password' };
window.__open = () => { openMachineDesktop(app, M); return true; };
window.__closeAll = () => { for (const b of document.querySelectorAll('#machine-desktop-signin .file-tool-btn, #machine-desktop-dialog .dialog-close')) b.click(); for (const id of [...wm.windows.keys()]) wm.closeWindow(id); document.querySelectorAll('#machine-desktop-signin, #machine-desktop-dialog, #global-toasts').forEach((e) => e.remove()); return true; };
window.__openHost = (hostId, label) => { openMachineDesktop(app, { hostId, label, setup: 'darwin', code: 'desktop_ready', auth: 'ard' }); return true; };   // B-e16b: a Mac
window.__dialog = () => { showMachineDesktopDialog(app, M, { recheck: async () => M }); return true; };
// the machine's «…» on Manage agents, with that line in it as the page puts it there (row B-6631: src/lib/manage-agents.js, the machine line's \`more\`)
window.__chip = (kept) => { const w = signinWords(kept === true ? { kept: true } : (kept || null)); const m = showContextMenu(20, 20, [...(w ? [{ ...w, action() { } }] : []), { label: 'WIN-DESK1', action() { } }], 'context-menu', { extraClass: 'row-more-menu' }); m.id = 'chip-card'; if (w) m.querySelector('.context-menu-item').classList.add('zz-signin'); return true; };`;
await esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(root, 'page.js'), loader: { '.css': 'empty' }, logLevel: 'error' });
// ⑫'s page: the dialog WITHOUT B-e16b's two lines (its «could not be used» line, its «why no tick» sentence) — the release's silence
const MD_SRC = fs.readFileSync(path.join(REPO, 'src/lib/machine-desktop.js'), 'utf8');
// r7286 (1): the two lines found by their STABLE class names (never a prefix the unit itself may restate); a line NOT found stops ⑫ by
// name — the copy is not built, nothing is edited at an empty anchor
const lineWith = (src, cls) => src.split('\n').find((l) => l.includes(`w.className = '${cls}'`)) || '';
const UNUSED_LINE = lineWith(MD_SRC, 'machine-desktop-signin-unusable'), CANNOT_LINE = lineWith(MD_SRC, 'machine-desktop-signin-cannot');
const CHIP_SRC = fs.readFileSync(path.join(REPO, 'src/lib/machine-signin-chip.js'), 'utf8');
const CHIP_STOPS = "state.refused ? 'refused' : state.unusable && (state.unusable.kind === 'unanswered' || state.unusable.kind === 'held') ? state.unusable.kind : null";   // B-e16b's follow: + held
const RED_BUILT = !!UNUSED_LINE && CANNOT_LINE.startsWith('    } else if (s.cannot) {') && CHIP_SRC.split(CHIP_STOPS).length === 2;
ok(RED_BUILT, `⑫'s copy: the dialog's two B-e16b lines found by their class names and the chip's stop line found — ${RED_BUILT ? 'the copy is built' : 'NOT FOUND: the copy is not built and ⑫ is red by name'}`, { unused: !!UNUSED_LINE, cannot: !!CANNOT_LINE, chip: CHIP_SRC.split(CHIP_STOPS).length - 1 });
if (RED_BUILT) {
  const SILENT = editAnchor(editAnchor(MD_SRC, UNUSED_LINE + '\n', '', 'src/lib/machine-desktop.js'), CANNOT_LINE, '    }', 'src/lib/machine-desktop.js');
  const SILENT_CHIP = editAnchor(CHIP_SRC, CHIP_STOPS, 'null', 'src/lib/machine-signin-chip.js');   // the release's chip: it stops its promise only where it cannot speak
  await esbuild.build({ stdin: { contents: entry, resolveDir: REPO, loader: 'js' }, bundle: true, format: 'iife', platform: 'browser', target: 'es2020', outfile: path.join(root, 'page-red.js'), loader: { '.css': 'empty' }, logLevel: 'error',
    plugins: [{ name: 'silent-dialog', setup(b) {
      b.onLoad({ filter: /src\/lib\/machine-desktop\.js$/ }, () => ({ contents: SILENT, loader: 'js', resolveDir: path.join(REPO, 'src/lib') }));
      b.onLoad({ filter: /src\/lib\/machine-signin-chip\.js$/ }, () => ({ contents: SILENT_CHIP, loader: 'js', resolveDir: path.join(REPO, 'src/lib') }));
    } }] });
}
const web = express(); web.use(express.json()); web.use(R.router);
const CSS = ['style', 'viewers', 'chat', 'fonts'].filter((nm) => fs.existsSync(path.join(REPO, `public/${nm}.css`)));
for (const nm of CSS) web.get(`/${nm}.css`, (q, s) => s.type('text/css').send(fs.readFileSync(path.join(REPO, `public/${nm}.css`))));
web.get('/page.js', (q, s) => s.type('text/javascript').send(fs.readFileSync(path.join(root, 'page.js'))));
web.get('/page-red.js', (q, s) => (RED_BUILT ? s.type('text/javascript').send(fs.readFileSync(path.join(root, 'page-red.js'))) : s.status(404).end()));
web.get('/novnc.js', (q, s) => s.type('text/javascript').send(fs.readFileSync(NOVNC)));
const HTML = `<!doctype html><html data-theme="light"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${CSS.map((nm) => `<link rel="stylesheet" href="/${nm}.css">`).join('')}<style>body{margin:0;background:var(--bg-root);height:100vh;overflow:hidden}</style></head><body><script src="/page.js"></script></body></html>`;
web.get('/', (q, s) => s.type('text/html').send(HTML));
web.get('/red', (q, s) => s.type('text/html').send(HTML.replace('/page.js', '/page-red.js')));
const PORT = await freePort();
srv = http.createServer(web);
srv.on('upgrade', (req, socket, head) => bridge.handleUpgrade(req, socket, head, bridge.upgradeId(new URL(req.url, 'http://x').pathname)));
await new Promise((r) => srv.listen(PORT, '127.0.0.1', r));
const api = async (method, url, body) => { const r = await fetch(`http://127.0.0.1:${PORT}${url}`, { method, headers: { 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); return r.json().catch(() => null); };
const stateOf = async (host = HOST) => ((await api('GET', `/api/desktop/machine-desktop/signins?host=${host}`)) || {}).signin || null;
const fileNow = () => { try { return fs.readFileSync(path.join(dataDir, 'integrations.json'), 'utf8'); } catch { return ''; } };

// ── Chrome: a scratch profile, its own process group (killed whole at exit), headless ──
const CDP_PORT = await freePort();
const chromeHome = path.join(root, 'chrome-home'), chromeRun = path.join(root, 'chrome-run');
fs.mkdirSync(chromeHome, { recursive: true }); fs.mkdirSync(chromeRun, { recursive: true, mode: 0o700 });
const cenv = { ...driverEnv(process.env, { runnerNames: false, tmp: SCRUB_TMP }), HOME: chromeHome, XDG_RUNTIME_DIR: chromeRun };   // B-1279 second slice (主开发 r10926, lane lg-vault-file): through the one scrub (the displays dropped there), its HOME and runtime folder set after
chrome = spawn(CHROME, [...CHROME_QUIET, ...CHROME_STORE, '--headless=new', `--remote-debugging-port=${CDP_PORT}`, '--no-first-run', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage', '--hide-scrollbars', '--font-render-hinting=none', `--user-data-dir=${path.join(root, 'chrome-profile')}`, 'about:blank'], { stdio: 'ignore', env: cenv, detached: true });
chromeHeld = holdGroup(chrome);
const WebSocket = require(path.join(REPO, 'node_modules/ws'));
for (let i = 0; i < 120; i++) { try { await (await fetch(`http://127.0.0.1:${CDP_PORT}/json`)).json(); break; } catch { await sleep(250); } }
async function page(lang, red = false) {
  const tg = await (await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tg.webSocketDebuggerUrl, { maxPayload: 64 * 1024 * 1024 });
  await new Promise((r) => ws.on('open', r));
  let seq = 0; const pend = new Map();
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((r) => { const id = ++seq; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Runtime.enable'); await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: ONBOARDED_SOURCE });
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `try { localStorage.setItem('vibespace.lang', ${JSON.stringify(lang)}); } catch {}` });
  await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  const ev = async (expr) => { const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error('page threw: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 600)); return r.result?.result?.value; };
  const until = async (expr, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await ev(expr).catch(() => false)) return true; await sleep(100); } return false; };
  await cdp('Page.navigate', { url: `http://127.0.0.1:${PORT}/${red ? 'red' : ''}` }); await sleep(300); await until('typeof window.__open === "function"', 10000);
  const shot = async (file, sel) => {
    if (!SHOTS) return;
    fs.mkdirSync(SHOTS, { recursive: true });
    const r = await ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return [b.left, b.top, b.width, b.height]; })()`);
    const pic = await cdp('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, r[0] - 6), y: Math.max(0, r[1] - 6), width: r[2] + 12, height: r[3] + 12, scale: 1 } });
    fs.writeFileSync(path.join(SHOTS, file), Buffer.from(pic.result.data, 'base64'));
    console.log(`    (PNG ${path.join(SHOTS, file)})`);
  };
  return { cdp, ev, until, shot, close: () => ws.close() };
}
const WIN = '.vs-win[data-type="machine-desktop"]';
const DLG = '#machine-desktop-signin';
const asked = (p, ms = 15000) => p.until(`!!document.querySelector('${DLG} input[type=password]')`, ms);
const dialogFacts = (p) => p.ev(`(() => { const d = document.querySelector('${DLG}'); if (!d) return null; const k = d.querySelector('.machine-desktop-signin-keep input');
  return { said: d.querySelector('.machine-desktop-signin-said')?.textContent || '', refused: d.querySelector('.machine-desktop-signin-refused')?.textContent || null, locked: d.querySelector('.machine-desktop-signin-locked')?.textContent || null, where: d.querySelector('.machine-desktop-signin-locked-where')?.textContent || null,
    keep: k ? { checked: k.checked, label: d.querySelector('.machine-desktop-signin-keep').textContent } : null,
    unusable: d.querySelector('.machine-desktop-signin-unusable')?.textContent || null, cannot: d.querySelector('.machine-desktop-signin-cannot')?.textContent || null, user: !!d.querySelector('input[type=text]') }; })()`);
const typeUser = (p, user, pw) => p.ev(`(() => { const f = document.querySelector('${DLG} form'); f.querySelector('input[type=text]').value = ${JSON.stringify(user)}; f.querySelector('input[type=password]').value = ${JSON.stringify(pw)}; f.requestSubmit(); return true; })()`);
const tick = (p) => p.ev(`(() => { document.querySelector('${DLG} .machine-desktop-signin-keep input').click(); return true; })()`);
const type = (p, pw) => p.ev(`(() => { const f = document.querySelector('${DLG} form'); f.querySelector('input[type=password]').value = ${JSON.stringify(pw)}; f.requestSubmit(); return true; })()`);
const connected = (p, ms = 20000) => p.until(`(() => { const s = document.querySelector('${WIN} .desktop-strip-status'); return !!s && /已连接|接続/.test(s.textContent); })()`, ms);
const toast = (p, re, ms = 8000) => p.until(`[...document.querySelectorAll('#global-toasts .global-toast-body')].some((e) => ${re}.test(e.textContent))`, ms);
const reopen = async (p) => { await p.ev('window.__closeAll()'); await sleep(250); await p.ev('window.__open()'); };

console.log('① – ⑥ zh');
{
  const p = await page('zh');
  const n0 = mWin.seen.length;
  await p.ev('window.__open()');
  ok(verdictOf(await asked(p)), '① the window asks for the sign-in (nothing kept yet)');
  const f0 = await dialogFacts(p);
  ok(gateOf(f0) && f0.said === 'WIN-DESK1 需要它的 VNC 密码。VibeSpace 不会保存。' && gateOf(f0.keep) && f0.keep.checked === false && f0.keep.label === zhSays('Remember this machine’s sign-in') && !f0.refused && !f0.locked, '① 「…VibeSpace 不会保存。」 and the tick 「记住这台机器的登录」, unticked', f0);
  await tick(p);
  const f1 = await dialogFacts(p);
  ok(gateOf(f1) && f1.keep.checked === true && f1.said === 'WIN-DESK1 需要它的 VNC 密码。VibeSpace 会把它封进保险库，保险库解锁时自动登录。', '① ticked ⇒ the sentence says it is sealed in the vault and signs in by itself', f1 && f1.said);
  await p.shot('signin-ticked.png', `${DLG}`);
  await type(p, PW);
  ok(verdictOf(await connected(p)), '① the password typed ⇒ 已连接');
  ok(verdictOf(await toast(p, '/已记住 WIN-DESK1 的登录（封进了保险库）/')), '① the toast 「已记住 WIN-DESK1 的登录（封进了保险库）」 (主开发 r7425 (1): a space on both sides of a name a person gave)');
  const s1 = await stateOf();
  const file1 = fileNow();
  ok(gateOf(s1) && gateOf(s1.kept) && s1.auth === 'vnc' && gateOf(s1.auto) && gateOf(file1.includes(`desktop-signin/${HOST}`)) && !file1.includes(PW), '① the hub keeps the row (vnc · auto); integrations.json holds its ciphertext, never the password', s1);
  ok(verdictOf(mWin.seen.slice(n0).some((r) => r.type === 2 && r.verdict === 'ok')), '① the machine took the typed sign-in (noVNC in the page answered its challenge)');

  await reopen(p);
  let n1 = mWin.seen.length;
  const up = await connected(p);
  const dlg = await p.ev(`!!document.querySelector('${DLG}')`);
  ok(gateOf(up) && !dlg, '② reopened: NO dialog — 已连接 by itself', { up, dlg });
  ok(mWin.seen.slice(n1).filter((r) => r.verdict === 'ok').length === 1 && verdictOf(mWin.seen.slice(n1).every((r) => r.verdict !== 'refused')), '② the machine took the HUB\'s answer (one sign-in, none refused)', mWin.seen.slice(n1));

  mWin.st.password = PW2;
  await reopen(p);
  ok(verdictOf(await asked(p)), '③ the password changed on the machine: reopened ⇒ the dialog');
  const f3 = await dialogFacts(p);
  ok(gateOf(f3) && f3.refused === '上次记住的密码不对，请重输' && gateOf(f3.keep) && f3.keep.checked === true && f3.said === 'WIN-DESK1 需要它的 VNC 密码。VibeSpace 会把它封进保险库，保险库解锁时自动登录。', '③ 「上次记住的密码不对，请重输」, the tick ON (the sentence says sealed)', f3);
  await p.shot('signin-refused.png', `${DLG}`);
  await type(p, PW2);
  ok(gateOf(await connected(p)) && verdictOf(await toast(p, '/已记住 WIN-DESK1 的登录/')), '③ the new password typed ⇒ 已连接 + 「已记住」');
  const s3 = await stateOf();
  ok(gateOf(s3) && gateOf(s3.kept) && !s3.refused && gateOf(s3.auto) && s3.at >= s1.at, '③ the row rewritten: refused cleared, auto', s3);
  await reopen(p);
  ok(gateOf(await connected(p)) && !(await p.ev(`!!document.querySelector('${DLG}')`)), '③ the next window connects by itself again');

  eng.lock('test');
  const before4 = fileNow();
  await reopen(p);
  ok(verdictOf(await asked(p)), '④ the vault LOCKED: reopened ⇒ the dialog');
  const f4 = await dialogFacts(p);
  ok(gateOf(f4) && f4.locked === '保险库已锁定——先解锁后可自动登录' && f4.keep === null && f4.said === 'WIN-DESK1 需要它的 VNC 密码。VibeSpace 不会保存。', '④ 「保险库已锁定——先解锁后可自动登录」, no tick, 「不会保存」', f4);
  ok(gateOf(f4) && f4.where === zhSays('Unlock… at the top of the page; For you names what is waiting on it'), '④ …and the two facts (where to unlock, For you) on their own line beside it — the words stay verbatim (test-vault-words)', f4);
  await p.shot('signin-locked.png', `${DLG}`);
  await type(p, PW2);
  ok(verdictOf(await connected(p)), '④ typed ⇒ 已连接');
  await sleep(400);
  ok(fileNow() === before4, '④ nothing stored (integrations.json byte-identical)');
  await eng.unlock(VAULT_PW);
  await reopen(p);
  ok(gateOf(await connected(p)) && !(await p.ev(`!!document.querySelector('${DLG}')`)), '④ unlocked ⇒ by itself again');

  await p.ev('window.__closeAll()');
  await p.ev('window.__dialog()');
  ok(verdictOf(await p.until(`!!document.querySelector('#machine-desktop-dialog .machine-signin-forget')`, 8000)), '⑤ the machine\'s dialog shows 「忘掉登录」 (a sign-in is kept)');
  const fb = await p.ev(`(() => { const b = document.querySelector('#machine-desktop-dialog .machine-signin-forget'); return { text: b.textContent, title: b.title }; })()`);
  ok(fb.text === '忘掉登录' && verdictOf(/保险库/.test(fb.title)), '⑤ its words: 忘掉登录 (the title: sealed in the vault, forget to be asked again)', fb);
  await p.shot('machine-dialog.png', '#machine-desktop-dialog');
  await p.ev(`document.querySelector('#machine-desktop-dialog .machine-signin-forget').click()`);
  ok(gateOf(await toast(p, '/已忘掉 WIN-DESK1 的登录/')) && verdictOf(await p.until(`!document.querySelector('#machine-desktop-dialog .machine-signin-forget')`, 5000)), '⑤ pressed ⇒ 「已忘掉WIN-DESK1的登录」, the button gone');
  const s5 = await stateOf();
  ok(gateOf(s5) && s5.kept === false && !fileNow().includes(`desktop-signin/${HOST}`), '⑤ the row is gone', s5);
  await p.ev('window.__closeAll()');
  await p.ev('window.__open()');
  ok(verdictOf(await asked(p)), '⑤ the next window asks again');
  const f5 = await dialogFacts(p);
  ok(gateOf(f5) && gateOf(f5.keep) && f5.keep.checked === false && !f5.refused, '⑤ …with the tick off and no refused line', f5);
  await p.ev('window.__closeAll()');

  await p.ev('window.__chip(true)');
  const c6 = await p.ev(`(() => { const card = document.getElementById('chip-card'), c = card.querySelector('.zz-signin'); if (!c) return null; const a = card.getBoundingClientRect(), b = c.getBoundingClientRect();
    return { text: c.textContent, title: c.title, inside: b.left >= a.left && b.right <= a.right && b.top >= a.top && b.bottom <= a.bottom, oneLine: (() => { const q = document.createRange(); q.selectNodeContents(c); return new Set([...q.getClientRects()].map((x) => Math.round(x.top))).size === 1; })(), w: Math.round(b.width) }; })()`);
  ok(gateOf(c6) && c6.text === '已记住桌面登录…' && gateOf(c6.inside) && gateOf(c6.oneLine) && gateOf(/保险库/.test(c6.title)) && verdictOf(/忘掉/.test(c6.title)), '⑥ the line of the machine\'s «…», 「已记住桌面登录…」: one line inside the menu, its title says sealed in the vault + where to forget it', c6);
  await p.shot('machines-chip.png', '#chip-card');
  await p.ev(`document.getElementById('chip-card').remove(); window.__chip(false)`);
  ok(verdictOf(await p.ev(`!document.querySelector('#chip-card .zz-signin')`)), '⑥ none when nothing is kept');
  p.close();
}

console.log('⑦ ja');
{
  await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW2 });
  mWin.st.password = PW;
  const p = await page('ja');
  await p.ev('window.__open()');
  ok(verdictOf(await asked(p)), '⑦ ja: the remembered one refused ⇒ the dialog');
  const f7 = await dialogFacts(p);
  ok(gateOf(f7) && gateOf(f7.keep) && f7.keep.label === 'このマシンのサインインを記憶する' && f7.refused === '記憶したパスワードが通りませんでした。もう一度入力してください' && verdictOf(/保管庫に封印/.test(f7.said)), '⑦ ja words: このマシンのサインインを記憶する · 記憶したパスワードが通りませんでした… · 保管庫に封印', f7);
  await type(p, PW);
  ok(verdictOf(await connected(p)), '⑦ typed ⇒ connected');
  p.close();
}

console.log('⑧ RED CONTROL');
{
  const s = await stateOf();
  const p = await page('zh');
  bridge = mkBridge(DSblind);
  await p.ev('window.__open()');
  const askedBlind = await asked(p, 10000);
  bridge = mkBridge(DS);
  await p.ev('window.__closeAll()');
  await p.ev('window.__open()');
  const upReal = await connected(p);
  const dlgReal = await p.ev(`!!document.querySelector('${DLG}')`);
  ok(gateOf(s) && gateOf(s.auto) && gateOf(askedBlind) && gateOf(upReal) && !dlgReal, '⑧ a relay that ignores the remembered sign-in ⇒ the window ASKS (the real one: by itself) — ②\'s leg can fail', { auto: s && s.auto, askedBlind, upReal, dlgReal });
  p.close();
}

console.log('⑨ – ⑫ B-e16b: a Mac');
{
  const ZH_BYTES = zhSays('VibeSpace could not use the remembered sign-in this time: the machine’s sign-in could not be checked. Sign in by hand.');   // 主开发 r7425 (2): what a person can do
  const ZH_CANNOT = zhSays('VibeSpace cannot sign in to this Mac by itself (its sign-in uses a key longer than VibeSpace speaks), so it does not offer to remember it.');
  const p = await page('zh');
  store.setMachineValues('desktop-signin', MAC5, { auth: 'ard', username: MACU, password: PWA });   // sealed as a person sealed it before the fix
  const n9 = mMac5.seen.length;
  await p.ev(`window.__openHost(${JSON.stringify(MAC5)}, 'MAC-512')`);
  ok(verdictOf(await asked(p)), '⑨ a current Mac whose remembered sign-in could not be used THIS time ⇒ the dialog');
  const f9 = await dialogFacts(p);
  ok(gateOf(f9) && f9.unusable === ZH_BYTES && gateOf(f9.keep) && f9.keep.checked === true && f9.user === true && !f9.refused && !f9.cannot, '⑨ it SAYS so: 「' + ZH_BYTES + '」 — the tick ON, a name and a password asked (never the first-time words as if nothing were kept)', f9);
  await p.shot('signin-unusable.png', DLG);
  await typeUser(p, MACU, PWA);
  ok(verdictOf(await connected(p)), '⑨ the name + password typed ⇒ 已连接 (the page\'s own ARD over the 512-byte key)');
  ok(gateOf(mMac5.seen.slice(n9).some((r) => r.ardRaw)) && verdictOf(mMac5.seen.slice(n9).some((r) => r.verdict === 'ok' && r.keyLen === 512)), '⑨ the machine saw the hub\'s try (its bad values) and then took the typed sign-in', mMac5.seen.slice(n9));
  await p.ev('window.__closeAll()'); await sleep(250);
  const n9b = mMac5.seen.length;
  await p.ev(`window.__openHost(${JSON.stringify(MAC5)}, 'MAC-512')`);
  const up9 = await connected(p, 25000);
  const dlg9 = await p.ev(`!!document.querySelector('${DLG}')`);
  ok(gateOf(up9) && !dlg9 && mMac5.seen.slice(n9b).length === 1 && mMac5.seen.slice(n9b)[0].verdict === 'ok' && mMac5.seen.slice(n9b)[0].keyLen === 512, '⑨ THE OWNER\'S CASE: the next window connects BY ITSELF — the hub\'s own 512-byte handshake, no dialog, nothing typed', { up9, dlg9, rows: mMac5.seen.slice(n9b) });
  await p.ev('window.__closeAll()'); await sleep(250);

  store.setMachineValues('desktop-signin', MACX, { auth: 'ard', username: MACU, password: PWA });
  await p.ev(`window.__openHost(${JSON.stringify(MACX)}, 'MAC-PAST')`);
  ok(verdictOf(await asked(p)), '⑩ a Mac past the bound ⇒ the dialog');
  const f10 = await dialogFacts(p);
  ok(gateOf(f10) && f10.unusable === null && f10.cannot === ZH_CANNOT && f10.keep === null, '⑩ ONE sentence says why the hub cannot sign in by itself and there is no tick: 「' + ZH_CANNOT + '」 — the box absent (never greyed)', f10);
  await p.shot('signin-cannot.png', DLG);
  await p.ev('window.__closeAll()'); await sleep(250);
  const n10 = mMacX.seen.length;
  await p.ev(`window.__openHost(${JSON.stringify(MACX)}, 'MAC-PAST')`);
  ok(gateOf(await asked(p)) && mMacX.seen.slice(n10).length === 1, '⑩ the same link\'s next window is not tried: ONE plain connection, the dialog', mMacX.seen.slice(n10));
  await p.ev('window.__closeAll()');
  const sx = await stateOf(MACX);
  await p.ev(`window.__chip(${JSON.stringify(sx)})`);
  const c10 = await p.ev(`(() => { const c = document.querySelector('#chip-card .zz-signin'); return c ? { text: c.textContent, title: c.title } : null; })()`);
  ok(gateOf(sx) && sx.cannot === 'key' && gateOf(c10) && c10.text === '已记住桌面登录，但在此用不了…' && verdictOf(/无法自行登录/.test(c10.title)), '⑩ the Machines chip makes no working promise: 「已记住桌面登录，但在此用不了…」', { sx, c10 });
  await p.shot('machines-chip-cannot.png', '#chip-card');
  await p.ev(`document.getElementById('chip-card').remove()`);
  // r7286 (2): THE CHIP SAYS ONLY WHAT IS TRUE — a row the machine refused, or one it never answered: the hub will not sign in by itself
  const chipOf = async (st) => { await p.ev(`window.__chip(${JSON.stringify(st)})`); const c = await p.ev(`(() => { const c = document.querySelector('#chip-card .zz-signin'); return c ? { text: c.textContent, title: c.title } : null; })()`); await p.ev(`document.getElementById('chip-card').remove()`); return c; };
  const cRef = await chipOf({ kept: true, auto: false, refused: true }), cUna = await chipOf({ kept: true, auto: false, unusable: { kind: 'unanswered' } }), cOk = await chipOf({ kept: true, auto: true });
  ok(cRef && cRef.text === '已记住桌面登录，但在此用不了…' && /拒绝了记住的登录/.test(cRef.title) && cUna && cUna.text === '已记住桌面登录，但在此用不了…' && /没有回应记住的登录/.test(cUna.title) && cOk && cOk.text === '已记住桌面登录…' && /自动登录/.test(cOk.title),
    '⑩b the chip makes no working promise for a row the machine REFUSED (「…拒绝了记住的登录…」) or one it never ANSWERED (「…没有回应…」); a working row keeps 「已记住桌面登录…」', { cRef, cUna, cOk });
  p.close();

  const pj = await page('ja');
  await pj.ev(`window.__openHost(${JSON.stringify(MACX)}, 'MAC-PAST')`);
  ok(verdictOf(await asked(pj)), '⑪ ja: the dialog');
  const f11 = await dialogFacts(pj);
  ok(gateOf(f11) && f11.unusable === null && f11.cannot === 'VibeSpace はこの Mac に自動でサインインできません（VibeSpace が対応するより長い鍵を使うサインインです）。そのため記憶は提案しません。', '⑪ ja: the one sentence', f11);
  await pj.ev('window.__closeAll()');
  pj.close();

  if (!RED_BUILT) ok(false, '⑫ RED: its copy was not built (an anchor not found, named above) — the control cannot run');
  const pr = RED_BUILT ? await page('zh', true) : null;
  if (pr) {
  mMac5.st.ardRawLeft = 1;
  await pr.ev(`window.__openHost(${JSON.stringify(MAC5)}, 'MAC-512')`);
  ok(verdictOf(await asked(pr)), '⑫ RED page: the 512 Mac whose try could not be used ⇒ the dialog');
  const fr5 = await dialogFacts(pr);
  const st5 = await stateOf(MAC5);   // the hub DID try and said so: the page's silence is the copy's, never the hub's
  await pr.ev('window.__closeAll()'); await sleep(250);
  await pr.ev(`window.__openHost(${JSON.stringify(MACX)}, 'MAC-PAST')`);
  ok(verdictOf(await asked(pr)), '⑫ RED page: the Mac past the bound ⇒ the dialog');
  const frx = await dialogFacts(pr);
  const stx = await stateOf(MACX);
  await pr.ev('window.__closeAll()');
  ok(gateOf(st5) && gateOf(st5.unusable) && st5.unusable.kind === 'bytes' && gateOf(stx) && stx.cannot === 'key' && gateOf(fr5) && fr5.unusable === null && gateOf(frx) && frx.unusable === null && frx.cannot === null && frx.keep === null, '⑫ RED (the dialog without those two lines): the hub said unusable (bytes) and cannot (key), the copy\'s dialog says NOTHING of either — the release\'s silence; ⑨ / ⑩ can fail', { st5, stx, fr5, frx });
  await pr.ev(`window.__chip(${JSON.stringify({ kept: true, auto: false, refused: true })})`);
  const cRed = await pr.ev(`(() => { const c = document.querySelector('#chip-card .zz-signin'); return c ? c.textContent : null; })()`);
  ok(cRed === '已记住桌面登录…', '⑫ RED (the release\'s chip, in the copy): a REFUSED row still reads 「已记住桌面登录…」 — the promise ⑩b takes away', cRed);
  pr.close();
  }
  for (const h of [MAC5, MACX]) store.clearMachineValues('desktop-signin', h);
}

console.log('⑬ B-e16b\'s follow: the marks file NOT READ — a remembered sign-in is not sent by itself, the dialog and the chip say so (zh, en)');
{
  // a second hub layer over a data folder of its own whose marks file is TORN: the real store read, the real state — no plant
  const heldDir = path.join(root, 'hub-held'); fs.mkdirSync(heldDir, { recursive: true });
  fs.writeFileSync(path.join(heldDir, 'desktop-signin-marks.json'), '{"v":1,"marks":{"win-a":{"row":');
  mWin.st.password = PW;
  store.setMachineValues('desktop-signin', HOST, { auth: 'vnc', username: '', password: PW });   // sealed BEFORE that layer's start: the right password
  const accessH = require(path.join(REPO, 'src/server/desktop-access.js')).create({ hosts, install: false, tmpBase: root, integrations: store, log: quiet, probeMs: 3000, dataDir: heldDir });
  await accessH.marksRead();
  await accessH.openMachineDesktop(HOST);   // its probe first (a connection of its own): the window's count below is the window's alone
  const bridgeH = DS.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => accessH.machineDesktopTarget(id), forwardPicture: (h, p) => accessH.forwardPicture(h, p) });
  const bridgeReal = bridge; bridge = bridgeH;
  const VNC_CTX = { status: async () => ({ available: true, running: false }) };
  R.setup({ access: accessH, stream: bridgeH, vnc: VNC_CTX });
  ok(accessH.signinMarksState().state === 'held', '⑬ the second layer read its torn marks file as NOT READ (held)', accessH.signinMarksState());
  const WORDS = {
    zh: { said: 'VibeSpace 暂时不使用记住的登录：它没能读取之前登录尝试的记录。请手动登录。', chip: '已记住桌面登录，但在此用不了…', tip: 'VibeSpace 暂时不使用记住的登录：它没能读取之前登录尝试的记录。' },
    en: { said: 'VibeSpace is not using the remembered sign-in for now: its record of earlier sign-in tries is not read. Sign in by hand.', chip: 'Desktop sign-in remembered, not usable here…', tip: 'VibeSpace is not using the remembered sign-in for now: its record of earlier sign-in tries is not read.' },
  };
  for (const lang of ['zh', 'en']) {
    const w = WORDS[lang], sfx = lang === 'zh' ? '' : '-' + lang;
    const ph = await page(lang);
    const n13 = mWin.seen.length;
    await ph.ev('window.__open()');
    const cut0 = mWin.strangers(); await probeProto(mWin.port, { timeoutMs: 3000 });   // (a neighbour looks at every open port meanwhile, as test-port-forward does: no viewer, and no sign-in)
    for (let i = 0; i < 150 && mWin.strangers() - cut0 < 2; i++) await sleep(20);
    ok(mWin.strangers() - cut0 === 2, `⑬ ${lang}: a neighbour's look at the port, a TLS hello and an HTTP request, is none of the connections counted below`, mWin.strangers() - cut0);
    ok(gateOf(await asked(ph)) && mWin.seen.slice(n13).length === 1, `⑬ ${lang}: the marks not read ⇒ the remembered sign-in (the right password) is NOT sent by itself — one plain connection, the dialog asks`, mWin.seen.slice(n13));
    const f13 = await dialogFacts(ph);
    ok(gateOf(f13) && f13.unusable === w.said && !f13.refused && !f13.cannot, `⑬ ${lang}: the dialog says so — 「${w.said}」`, f13);
    await ph.shot(`signin-held${sfx}.png`, DLG);
    await ph.ev('window.__closeAll()');
    const sh = await stateOf(HOST);
    await ph.ev(`window.__chip(${JSON.stringify(sh)})`);
    const c13 = await ph.ev(`(() => { const c = document.querySelector('#chip-card .zz-signin'); return c ? { text: c.textContent, title: c.title } : null; })()`);
    ok(gateOf(sh) && gateOf(sh.unusable) && sh.unusable.kind === 'held' && sh.auto === false && gateOf(c13) && c13.text === w.chip && c13.title === w.tip, `⑬ ${lang}: the Machines chip makes no working promise — 「${w.chip}」, its title 「${w.tip}」`, { sh, c13 });
    await ph.shot(`machines-chip-held${sfx}.png`, '#chip-card');
    await ph.ev(`document.getElementById('chip-card').remove()`);
    ph.close();
  }
  bridge = bridgeReal;
  R.setup({ access, stream: bridgeReal, vnc: VNC_CTX });
  try { accessH.shutdown(); } catch { /* gone */ }
  store.clearMachineValues('desktop-signin', HOST);
}

for (const r of copiesCensus(MUT.files, MUT.dir, REPO, { minCopies: 3 })) ok(verdictOf(r.pass), 'tree: ' + r.name, r.pass ? undefined : r.detail);
try { access.shutdown(); } catch { /* gone */ }
try { eng.close(); } catch { /* gone */ }
cleanup();   // before the verdict, so an end not sent counts in it
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
