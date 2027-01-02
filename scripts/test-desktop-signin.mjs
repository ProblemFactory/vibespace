#!/usr/bin/env node
// A MACHINE'S DESKTOP SIGN-IN, REMEMBERED (lane desktop-vnc-remember, owner 2026-10-19 「现在远程桌面密码能保留了吧 就存到 vault 里？」)
// — fast, in-process: the REAL vault engine (set up, unlocked, locked), the REAL integration store (its key is the vault's), the
// REAL access layer + routes + the ONE picture bridge (desktop-stream + the RFB relay + src/server/rfb-signin.js's gate), over
// stand-in paired machines whose agent's tcpForward reaches scripts/fake-vnc-machine.mjs — a VNC server that CHECKS the sign-in
// with code the hub does not share (noVNC's own DES; node's DiffieHellman + AES for ARD). The "browser" is a minimal RFB
// client over the bridge's WebSocket: it signs in only when told a password, and keeps every byte it was sent.
//   §1 the crypto: the hub's VNC answer = noVNC's (8 passwords × random challenges, short / long / non-ASCII); the ARD block
//      opens with the machine's own DH (a UTF-8 name, a 70-byte password cut at 63); the type tables
//   §2 nothing kept: connect says kept false · can true · auto false; the viewer meets the machine's own sign-in (asked [2]);
//      people only (an agent token ⇒ 403 on every door); refusals by name (no password 400, an unknown machine 404)
//   §3 REMEMBER (VNC password): the answer is the state (no password); integrations.json holds the row's ciphertext, never
//      the password; the viewer — given NO password — meets a server that asks nothing (types [1]) and reaches the desktop;
//      the machine saw the hub's answer and took it; one audit line, one log line, neither with the password
//   §4 TightVNC: a machine that offers only [16] (and [16, 2]) — the hub speaks Tight's sub-auth (or picks 2)
//   §5 a Mac (ARD, name + password): remembered, signed in by the hub; ARD without a name ⇒ 400; an UltraVNC machine (MSLogonII,
//      113 — a sign-in the hub does not speak): can false, remember ⇒ 409 signin_unsupported (the dialog offers no tick there);
//      an RFB 3.3 server (it picks VNC auth itself — the gate never answers one): can false, remember ⇒ 409 (verify r1)
//   §6 WRONG (the password changed on the machine): the hub's try is refused, the viewer meets the machine's own sign-in on a
//      FRESH connection (nothing of the refused one reached it); the row stays (cleared nothing); GET says refused; the next
//      window is NOT tried again (one plain connection); the person signs in with the new one + remembers ⇒ auto again
//   §7 LOCKED vault: state locked · kept · not auto; the viewer meets the machine's own sign-in; remember ⇒ 409 vault_locked
//      and integrations.json is byte-identical; forget (the Mac's) works while locked; unlock ⇒ remember works again
//   §8 forget + UNPAIR: forget ⇒ kept false, the next viewer is asked; the access layer's hosts.onRemoved listener forgets
//      the machine's desktop sign-in AND its RemoteApp sign-in; the REAL HostManager calls its removal listeners
//   §9 THE SINKS: every password used — never in a route answer, the console, the logs, a store broadcast, an audit row, any
//      file under the data dir, or ANY byte a viewer was sent (the hub never hands it to a browser); the sinks were live
//   CONTROLS (patched copies, scripts/mutant-copy.mjs): a planted log line in rememberSignin ⇒ the log sink sees it; the
//   registry row's password `secret: false` ⇒ integrations.json holds the plaintext (the seal census is RED); a relay that
//   ignores the remembered sign-in ⇒ §3's viewer is asked [2]
//   §5g «REFUSED» OUTLIVES A START (B-e16b's follow, 主开发 r7286 / r7338): the marks file through the REAL store writer — a layer
//      refused, stopped; the next layer over the same folder does NOT try that row (the machine sees no second wrong try); unanswered
//      the same; a new sign-in clears it — RED (memory-only marks, a copy): the next layer tries the refused row again. A marks file
//      NOT READ (torn / another shape): no row sealed before the start is sent by itself, the state says «held», one journal line,
//      the file byte-identical; a person's NEW sign-in works as always; «Forget sign-in» sets the file aside BY NAME. THE READ OFF
//      THE LOOP: a window opened before the read landed sends nothing. The fresh read's round: a «not there» right after a failed
//      read is read ONCE more (held, the window asks; twice ⇒ none); Forget while a read is in flight — the old read never lands
//      (RED: a copy with no generation holds the marks again); a row this life did not seal is judged by the marks whatever its
//      time says (RED: the clock rule, a copy — sent by itself); a read that never answers is said once and held past its bound
//   §10 the words: every new key has zh + ja; the brief's zh sentences verbatim
//   B-e16b (lane nl-mounts, 主开发 r7231 — the owner's report: a Mac's remembered sign-in was NEVER used: a current Mac offers a
//   512-byte ARD key, the gate refused every key past 256 bytes):
//   §5b A CURRENT MAC (512 bytes, RFC 3526's 4096-bit prime) and THE BOUND (1024): signed in by the hub through the real bridge;
//      a row sealed as the release sealed it (same kind, same fields, written straight into the store) is used with nothing typed;
//      RED (the release's 256-byte cap, in a copy of the gate the real bridge loads): the 512 Mac's viewer is asked
//   §5c THE MACHINE's BYTES (a device input): a key length of 0 or past the bound, a prime of 0 / 1 / 3 / even, a generator of
//      0 / 1 / not below the prime, a public value of 0 / 1 / p − 1 / not below the prime, more bytes than a sign-in needs —
//      each ends «unusable» BY NAME before any math: nothing more is sent, no worker starts; RED (the judge removed): a worker starts
//   §5d THE LOOP: ONE handshake of 128, 512 and 1024 bytes is worked out in ONE worker, never on the hub's thread, whose loop turns on
//      before the answer; what that thread pays beside it is at most a quarter of what the same 512-byte agreement costs it ON the loop
//      (its own processor time, never two walls: r18398); RED (the agreement on the loop, a copy — the release's road for a current
//      Mac): worked out there, whole, in ONE turn, no worker
//   §5e AT MOST ARD_IN_FLIGHT at once (the third waits its turn and answers); a worker silent past its bound ⇒ «unusable» (time),
//      ended; the worker is handed the machine's PUBLIC values only — a spy worker never sees the name or the password;
//      RED (the cap lifted, a copy): three run at once
//   §5f THE STATE THE PAGE WORDS: a remembered sign-in the hub could not use is `unusable` { kind } (never a refusal: tried again
//      at the next window, once a socket); a form the hub learned it does not speak is `cannot: 'form'` — no tick, no auto,
//      remember ⇒ 409; a fresh connect asks again
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { scratch } from './scratch.mjs';
import { mutantCopies, copiesCensus } from './mutant-copy.mjs';
import { fakeVncMachine, novncDes, OAKLEY2, modpPrime, machineDh } from './fake-vnc-machine.mjs';
import { verdictOf, gateOf as gateOfGuard } from './lib/check.mjs';
import { zhSays } from './lib/zh-words.mjs';   // what the page says in Chinese, by its English: a name that changes everywhere at once changes here with it
const require = createRequire(import.meta.url);
const repo = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const RS = require(path.join(repo, 'src/server/rfb-signin.js'));
const ARD_MATH = require(path.join(repo, 'src/server/rfb-ard-math.js'));   // the ONE instance the gate (and each copy of it) asks for the agreement
const VE = require(path.join(repo, 'src/server/vault-engine.js'));
const IS = require(path.join(repo, 'src/server/integration-store.js'));
const A = require(path.join(repo, 'src/server/desktop-access.js'));
const DS = require(path.join(repo, 'src/server/desktop-stream.js'));
const R = require(path.join(repo, 'src/routes/desktop-apps.js'));
const { HostManager } = require(path.join(repo, 'src/hosts.js'));
const { BOX_CIPHERTEXT_RE } = require(path.join(repo, 'src/secret-box.js'));
const express = require('express');
const { WebSocket } = require('ws');
const MUT = mutantCopies('dsi', repo);
let pass = 0, fail = 0;
const ok = (c, name, extra) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log(`  ✓ ${name}`); } else { fail++; console.error(`  ✗ ${name}${extra !== undefined ? ' — ' + JSON.stringify(extra).slice(0, 600) : ''}`); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const section = async (title, fn) => { console.log(title); try { await fn(); } catch (e) { ok(false, `${title.split(' ')[0]} threw — ${(e && e.message) || e}`, String((e && e.stack) || '').split('\n').slice(1, 4).map((x) => x.trim()).join(' | ')); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000, step = 30) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const v = await fn(); if (v) return v; await sleep(step); } return null; };

// ── the secrets, built at runtime from shapes ──
const PW = ['Vn', crypto.randomBytes(2).toString('hex'), '!'].join('');          // a VNC password (≤ 8 count)
const PW2 = ['Wq', crypto.randomBytes(2).toString('hex'), '#'].join('');
const PWA = ['Ma', crypto.randomBytes(5).toString('hex'), 'c-ü'].join('');      // the Mac's
const SECRETS = [PW, PW2, PWA];
const VAULT_PW = 'vault-' + crypto.randomBytes(6).toString('hex');
const HOST = 'win-a', MAC = 'mac-a', ULTRA = 'win-u', OLD = 'win-33';

const root = scratch('dsi');
fs.mkdirSync(root, { recursive: true });
const dataDir = path.join(root, 'data'); fs.mkdirSync(dataDir, { recursive: true });

// ── the spies: console + the logs ──
const said = [];
for (const k of ['log', 'warn', 'error', 'info']) { const orig = console[k].bind(console); console[k] = (...a) => { said.push(a.map(String).join(' ')); if (k !== 'log' || !String(a[0]).startsWith('[')) orig(...a); }; }
const logs = [];
const spyLog = { log: (...a) => logs.push(a.join(' ')), warn: (...a) => logs.push(a.join(' ')), error: (...a) => logs.push(a.join(' ')), info: (...a) => logs.push(a.join(' ')) };
const quiet = { log() { }, warn() { }, error() { }, info() { } };

// ── the machines: one fake VNC server each, reached through a stand-in agent's tcpForward ──
const mWin = await fakeVncMachine({ mode: 'vnc', password: PW, name: 'WIN-A' });
const mMac = await fakeVncMachine({ mode: 'ard', username: 'user ü', password: PWA, name: 'MAC-A' });
const mUltra = await fakeVncMachine({ mode: 'mslogon', name: 'WIN-U' });
const mOld = await fakeVncMachine({ mode: 'rfb33', password: PW, name: 'WIN-33' });
// B-e16b: a current Mac (512 B), one at the bound (1024 B), one past it (a key length of 1025 and nothing more), one whose prime is even
const P512 = modpPrime('modp16'), P1024 = modpPrime('modp18');
const u16b = (n) => Buffer.from([(n >> 8) & 255, n & 255]);
const EVEN512 = Buffer.from(P512); EVEN512[EVEN512.length - 1] &= 0xfe;
const MAC5 = 'mac-5', MACB = 'mac-b', MACX = 'mac-x', MACBAD = 'mac-bad', WINR = 'win-r', WINO = 'win-o';   // win-o: another machine's mark at a Forget (r7427 (3))   // win-r: B-e16b's follow (marks across a start)
const PWR = ['Rr', crypto.randomBytes(2).toString('hex'), '%'].join(''), PWR2 = ['Rs', crypto.randomBytes(2).toString('hex'), '&'].join('');
const mMac5 = await fakeVncMachine({ mode: 'ard', username: 'user ü', password: PWA, name: 'MAC-5', ardPrime: P512 });
const mMacB = await fakeVncMachine({ mode: 'ard', username: 'user ü', password: PWA, name: 'MAC-B', ardPrime: P1024 });
const mMacX = await fakeVncMachine({ mode: 'ard', username: 'user ü', password: PWA, name: 'MAC-X', ardRaw: { header: Buffer.concat([Buffer.from([0, 2]), u16b(1025)]) } });
const mMacBad = await fakeVncMachine({ mode: 'ard', username: 'user ü', password: PWA, name: 'MAC-BAD', ardRaw: { generator: Buffer.from([0, 2]), prime: EVEN512, serverKey: Buffer.alloc(512, 7) } });
const MACHINES = { [HOST]: { m: mWin, platform: 'win32', name: 'Lab PC' }, [MAC]: { m: mMac, platform: 'darwin', name: 'Lab Mac' }, [ULTRA]: { m: mUltra, platform: 'win32', name: 'Ultra PC' }, [OLD]: { m: mOld, platform: 'win32', name: 'Old PC' },
  [WINR]: { m: await fakeVncMachine({ mode: 'vnc', password: PWR, name: 'WIN-R' }), platform: 'win32', name: 'Lab PC R' },
  [WINO]: { m: await fakeVncMachine({ mode: 'vnc', password: PWR, name: 'WIN-O' }), platform: 'win32', name: 'Lab PC O' },
  [MAC5]: { m: mMac5, platform: 'darwin', name: 'Mac 512' }, [MACB]: { m: mMacB, platform: 'darwin', name: 'Mac 1024' }, [MACX]: { m: mMacX, platform: 'darwin', name: 'Mac past' }, [MACBAD]: { m: mMacBad, platform: 'darwin', name: 'Mac bad' } };
const dmOf = (hostId) => {
  const net = require('node:net');
  return {
    status: () => ({ connected: true, info: { platform: MACHINES[hostId].platform, capabilities: [] } }),
    desktopServe: async () => ({ ok: false, code: 'unused', error: 'this stand-in runs no desktop-serve op' }),
    tcpForward: async () => {
      const s = net.connect(MACHINES[hostId].m.port, '127.0.0.1');
      await new Promise((r, j) => { s.once('connect', r); s.once('error', j); });
      const h = { onData: null, onClose: null, write: (b) => s.write(b), close: () => s.destroy() };
      s.on('data', (b) => h.onData && h.onData(b)); s.on('close', () => h.onClose && h.onClose()); s.on('error', () => { });
      return h;
    },
  };
};
const dms = Object.fromEntries(Object.keys(MACHINES).map((h) => [h, dmOf(h)]));
const removedFns = [];
const hosts = {
  deviceBounded: async (id) => dms[id], connectedDevice: (id) => dms[id] || null, get: (id) => (MACHINES[id] ? { id, name: MACHINES[id].name, transport: 'dial' } : null),
  isLocal: (id) => !id || id === 'local', list: () => Object.keys(MACHINES).map((id) => ({ id, name: MACHINES[id].name, transport: 'dial' })), linkState: () => 'online',
  onRemoved: (fn) => { removedFns.push(fn); return () => { }; },
};

// ── the vault (set up, unlocked) → the store → the access layer → the bridge + routes ──
const eng = VE.create({ dataDir, kdf: { N: 1024, r: 8, p: 1 }, log: quiet, idleTimer: false });
const su = await eng.setup(VAULT_PW);
const frames = [], audits = [];
const store = IS.create({ dataDir, env: {}, broadcast: (m) => frames.push(JSON.stringify(m)), log: spyLog });
const access = A.create({ hosts, install: false, tmpBase: root, integrations: store, audit: (line) => { audits.push(JSON.stringify(line)); return line; }, log: spyLog, probeMs: 3000 });
const mkBridge = (relayLog) => DS.create({ auth: { requestAuthed: () => true }, log: relayLog, pingMs: 5000, resolveTarget: (id) => access.machineDesktopTarget(id), forwardPicture: (h, p) => access.forwardPicture(h, p) });
let bridge = mkBridge(spyLog);
R.setup({ access, stream: bridge, vnc: { status: async () => ({ available: true, running: false }) } });
const app = express(); app.use(express.json()); app.use(R.router);
const srv = http.createServer(app);
srv.on('upgrade', (req, socket, head) => bridge.handleUpgrade(req, socket, head, bridge.upgradeId(new URL(req.url, 'http://x').pathname)));
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `127.0.0.1:${srv.address().port}`;
const answers = [];
async function api(method, url, body, headers = {}) {
  const r = await fetch(`http://${base}${url}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text(); answers.push(text);
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, json, text };
}
const connect = (host) => api('POST', '/api/desktop/machine-desktop/connect', { host });
const stateOf = async (host) => (await api('GET', `/api/desktop/machine-desktop/signins?host=${host}`)).json?.signin || null;

/** THE "BROWSER": an RFB client over the bridge. `password` = what the person would type (null = they would be asked).
 *  → { how: 'hub' | 'typed' | 'asked' | 'refused' | 'closed', types, name, bytes } */
const received = [];
function viewer(host, { password = null, ms = 8000 } = {}) {
  return new Promise((resolve) => {
    const ws = new WebSocket(`ws://${base}/api/desktop/machine-desktop.${host}/stream`);
    ws.binaryType = 'nodebuffer';
    let buf = Buffer.alloc(0), stage = 'version', types = null, how = null, all = [], via = null, nm = null;
    const done = (v) => { if (how) return; how = v; clearTimeout(timer); const bytes = Buffer.concat(all); received.push(bytes); try { ws.close(); } catch { } resolve({ how: v, types, name: nm, bytes }); };
    const timer = setTimeout(() => done('timeout:' + stage), ms);
    ws.on('message', (d) => {
      all.push(Buffer.from(d)); buf = Buffer.concat([buf, Buffer.from(d)]);
      for (;;) {
        if (stage === 'version') { if (buf.length < 12) return; buf = buf.subarray(12); ws.send(Buffer.from('RFB 003.008\n')); stage = 'types'; continue; }
        if (stage === 'types') {
          if (buf.length < 1) return;
          const n = buf[0]; if (buf.length < 1 + n) return;
          types = [...buf.subarray(1, 1 + n)]; buf = buf.subarray(1 + n);
          if (n === 0) return done('refused');
          if (types.includes(1)) { ws.send(Buffer.from([1])); stage = 'result'; via = 'hub'; continue; }
          if (types.includes(2) && password != null) { ws.send(Buffer.from([2])); stage = 'challenge'; via = 'typed'; continue; }
          return done('asked');
        }
        if (stage === 'challenge') { if (buf.length < 16) return; ws.send(novncDes(password, buf.subarray(0, 16))); buf = buf.subarray(16); stage = 'result'; continue; }
        if (stage === 'result') { if (buf.length < 4) return; const s = buf.readUInt32BE(0); buf = buf.subarray(4); if (s !== 0) return done('refused'); ws.send(Buffer.from([1])); stage = 'serverinit'; continue; }
        if (stage === 'serverinit') { if (buf.length < 24) return; const nl = buf.readUInt32BE(20); if (buf.length < 24 + nl) return; nm = buf.subarray(24, 24 + nl).toString(); return done(via); }
        return;
      }
    });
    ws.on('close', () => done('closed:' + stage));
    ws.on('error', () => done('error:' + stage));
  });
}
const rowsSince = (m, n) => m.seen.slice(n);
const recordOf = () => { try { return JSON.parse(fs.readFileSync(path.join(dataDir, 'integrations.json'), 'utf8')).integrations || {}; } catch { return {}; } };

ok(gateOfGuard(su) && su.ok === true && gateOfGuard(eng.state) && eng.state() === 'unlocked', 'the vault is set up and unlocked (the store\'s key is the vault\'s)', su);

await section('§1 the crypto — the hub\'s answers against code it does not share', async () => {
  const pws = ['', 'a', 'pass', '12345678', '123456789abc', 'pässwörd', '密码12', PW];
  let same = 0;
  for (const p of pws) for (let i = 0; i < 4; i++) { const ch = crypto.randomBytes(16); if (Buffer.compare(RS.vncResponse(p, ch), novncDes(p, ch)) === 0) same++; }
  ok(same === pws.length * 4, `VNC auth: the hub's DES answer = noVNC's own (RFB.genDES) for ${pws.length} passwords × 4 challenges`, { same });
  const dh = crypto.createDiffieHellman(OAKLEY2, Buffer.from([2])); dh.generateKeys();
  const pk = dh.getPublicKey(); const pub = pk.length < 128 ? Buffer.concat([Buffer.alloc(128 - pk.length), pk]) : pk;
  const long = 'L'.repeat(70);
  const out = await RS.ardResponse({ generator: Buffer.from([0, 2]), prime: OAKLEY2, serverKey: pub }, '名前 user', long);   // B-e16b: the agreement in its worker, the sealing on the loop
  const sh = dh.computeSecret(out.subarray(128)); const shared = sh.length < 128 ? Buffer.concat([Buffer.alloc(128 - sh.length), sh]) : sh;
  const dc = crypto.createDecipheriv('aes-128-ecb', crypto.createHash('md5').update(shared).digest(), null); dc.setAutoPadding(false);
  const pt = Buffer.concat([dc.update(out.subarray(0, 128)), dc.final()]);
  const cut = (b) => { const z = b.indexOf(0); return b.subarray(0, z < 0 ? b.length : z).toString('utf8'); };
  ok(out.length === 256 && cut(pt.subarray(0, 64)) === '名前 user' && cut(pt.subarray(64)) === 'L'.repeat(63), 'ARD: the 128-byte block opens with the machine\'s own DH + MD5 + AES — the UTF-8 name, the password cut at 63 bytes, NUL-terminated; then the 128-byte public key', { len: out.length, user: cut(pt.subarray(0, 64)) });
  { // r7286 (3): a shared number SHORTER than the key (a leading nought byte) — EVERY run, never one in 256: the machine's exponent
    // fixed, the hub's found by a deterministic search from 2; the agreement LEFT-PADS it, and the machine (its own pad, its own math
    // here) opens the name and the password — RED (a copy whose bytesOf keeps the bare bytes): the machine opens garbage
    const MA = require(path.join(repo, 'src/server/rfb-ard-math.js'));
    const L = 128, P = BigInt('0x' + OAKLEY2.toString('hex')), b = 0x5eed5eedn, LIMIT = 1n << BigInt(8 * (L - 1));
    const pw = (base, e) => { let r = 1n, x = base % P, k = e; while (k > 0n) { if (k & 1n) r = (r * x) % P; k >>= 1n; x = (x * x) % P; } return r; };
    const padL = (n) => { let h = n.toString(16); if (h.length % 2) h = '0' + h; const v = Buffer.from(h, 'hex'); return Buffer.concat([Buffer.alloc(L - v.length), v]); };
    const y = pw(2n, b);
    let x = 2n; while (pw(y, x) >= LIMIT) x++;
    const opens = (out) => { const peer = BigInt('0x' + out.subarray(128).toString('hex')); const key = crypto.createHash('md5').update(padL(pw(peer, b))).digest(); const dc = crypto.createDecipheriv('aes-128-ecb', key, null); dc.setAutoPadding(false); const pt = Buffer.concat([dc.update(out.subarray(0, 128)), dc.final()]); const cut = (u) => { const z = u.indexOf(0); return u.subarray(0, z < 0 ? u.length : z).toString('utf8'); }; return { user: cut(pt.subarray(0, 64)), pass: cut(pt.subarray(64)) }; };
    const agreeWith = (M0) => { const r = M0.ardAgree({ generator: Buffer.from([0, 2]), prime: OAKLEY2, serverKey: padL(y) }, { exp: x }); const facts = { len: r.shared.length, lead: r.shared[0] }; return { facts, got: opens(RS.ardSeal(r, 'user ü', PWA)) }; };
    const real = agreeWith(MA);
    const MAsrc = fs.readFileSync(path.join(repo, 'src/server/rfb-ard-math.js'), 'utf8');
    const noPad = MUT.load('src/server/rfb-ard-math.js', editAnchor(MAsrc, '  return b.length >= len ? b.subarray(b.length - len) : Buffer.concat([Buffer.alloc(len - b.length), b]);', '  return b;', 'src/server/rfb-ard-math.js'), 'nopad');
    const red = agreeWith(noPad);
    ok(real.facts.len === 128 && real.facts.lead === 0 && real.got.user === 'user ü' && real.got.pass === PWA && (red.facts.len < 128 || red.got.pass !== PWA),
      `ARD: a shared number shorter than the key (exponent ${x}, every run) is left-padded to 128 bytes, and the machine opens the name and the password — RED (no pad): ${red.facts.len} bytes, the machine opens garbage`, { real: real.facts, red: red.facts });
  }
  ok(RS.rowAuthOf(30) === 'ard' && RS.rowAuthOf(2) === 'vnc' && RS.rowAuthOf(16) === 'vnc' && verdictOf([1, 6, 19, 22, 113].every((t) => RS.rowAuthOf(t) === null)), 'the kinds the hub speaks: 30 ard · 2 / 16 vnc — MSLogonII / VeNCrypt / RA2ne / XVP / None: nothing offered');
  ok(RS.pickType('vnc', [16, 2]) === 2 && RS.pickType('vnc', [16]) === 16 && RS.pickType('ard', [30, 2]) === 30 && RS.pickType('ard', [2]) === null && RS.pickType('user', [113]) === null && RS.pickType('nope', [2]) === null, 'the type it answers with: 2 before 16 for a VNC password; none the row speaks ⇒ null');
  ok(RS.namesUser('ard') === true && RS.namesUser('vnc') === false && RS.namesUser('toString') === false, 'a name rides an ARD row only');
  { // verify r1 → B-e16b (r7231 (1)): the ARD key length is judged BEFORE anything more is read — past the hub's bound (1024 B) a
    // form it does not speak, by name; the bound itself is read on (a current Mac's 512 and the bound are spoken: §5b)
    const ends = []; const gateOf = () => RS.signInGate({ auth: 'ard', username: 'u', password: 'p' }, { toServer() { }, toBrowser() { }, onEnd: (v) => ends.push(v) });
    const h = Buffer.alloc(4); h.writeUInt16BE(2, 0);
    const g1 = gateOf(); g1.fromServer(Buffer.from('RFB 003.008\n')); g1.fromServer(Buffer.from([1, 30])); h.writeUInt16BE(RS.ARD_MAX_KEY + 1, 2); g1.fromServer(h);
    const g2 = gateOf(); g2.fromServer(Buffer.from('RFB 003.008\n')); g2.fromServer(Buffer.from([1, 30])); h.writeUInt16BE(RS.ARD_MAX_KEY, 2); g2.fromServer(h); const waiting = !g2.ended; g2.abort('test over');
    ok(RS.ARD_MAX_KEY === 1024 && ends.length === 2 && ends[0].code === 'unusable' && ends[0].kind === 'key' && gateOfGuard(ends[0].why.includes(`key length ${RS.ARD_MAX_KEY + 1}`)) && gateOfGuard(waiting) && verdictOf(/test over/.test(ends[1].why)), `ARD: a key length past the hub's bound (${RS.ARD_MAX_KEY} B) is «unusable» by name, kind key, before anything more is read; the bound itself is read on`, ends);
  }
});

await section('§2 nothing kept — the machine asks, people only', async () => {
  const c = await connect(HOST);
  ok(c.status === 200 && gateOfGuard(c.json.signin) && c.json.signin.kept === false && c.json.signin.can === true && c.json.signin.auto === false && c.json.signin.locked === false, 'connect: kept false · can true (a VNC password the hub can speak) · auto false', c.json && c.json.signin);
  const n0 = mWin.seen.length;
  const v = await viewer(HOST);
  ok(v.how === 'asked' && JSON.stringify(v.types) === '[2]', 'the viewer meets the machine\'s own sign-in (types [2]) — the hub did not sign in', v.how);
  ok(rowsSince(mWin, n0).length === 1 && rowsSince(mWin, n0)[0].verdict === 'none', 'ONE connection reached the machine (plain)', rowsSince(mWin, n0));
  const tok = { Authorization: 'Bearer vsst_agent' };
  const doors = [await api('GET', `/api/desktop/machine-desktop/signins?host=${HOST}`, null, tok), await api('GET', '/api/desktop/machine-desktop/signins', null, tok), await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW }, tok), await api('POST', '/api/desktop/machine-desktop/signin/forget', { host: HOST }, tok)];
  ok(verdictOf(doors.every((d) => d.status === 403 && d.json && d.json.code === 'human_only')), 'people only: an agent token on every door ⇒ 403 human_only', doors.map((d) => d.status));
  const np = await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST });
  const unk = await api('POST', '/api/desktop/machine-desktop/signin', { host: 'nobody-x', password: PW });
  ok(np.status === 400 && np.json.code === 'bad-request' && unk.status === 404 && unk.json.code === 'unsupported-host', 'refused by name: no password ⇒ 400 · an unknown machine ⇒ 404', [np.status, np.json && np.json.code, unk.status, unk.json && unk.json.code]);
  ok(!recordOf()[`desktop-signin/${HOST}`], 'nothing was stored by a refusal');
});

let fileAfterRemember = null;
await section('§3 REMEMBER — sealed; the hub signs in; the viewer is never handed it', async () => {
  const r = await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW });
  ok(r.status === 200 && gateOfGuard(r.json.signin) && r.json.signin.kept === true && r.json.signin.auth === 'vnc' && r.json.signin.auto === true && !r.text.includes(PW), 'POST signin ⇒ the state (kept · vnc · auto) — no password in the answer', r.json);
  const rec = recordOf()[`desktop-signin/${HOST}`];
  fileAfterRemember = fs.readFileSync(path.join(dataDir, 'integrations.json'), 'utf8');
  ok(gateOfGuard(rec) && gateOfGuard(rec.values) && gateOfGuard(BOX_CIPHERTEXT_RE.test(rec.values.password)) && rec.values.auth === 'vnc' && !('username' in rec.values) && !fileAfterRemember.includes(PW), 'integrations.json: the password is the box\'s ciphertext, the kind plain, no name for a VNC password — the password\'s bytes nowhere in the file', rec);
  const n0 = mWin.seen.length;
  const v = await viewer(HOST); // NO password given — it would be asked if the hub did not sign in
  const rows = rowsSince(mWin, n0);
  ok(v.how === 'hub' && JSON.stringify(v.types) === '[1]' && v.name === 'WIN-A', 'the viewer meets a server that asks nothing (types [1]) and reaches the desktop (ServerInit WIN-A)', { how: v.how, types: v.types, name: v.name });
  ok(rows.length === 1 && rows[0].type === 2 && rows[0].verdict === 'ok' && rows[0].session === true, 'the machine saw ONE connection: type 2, the hub\'s answer checked by noVNC\'s DES — taken; the session followed', rows);
  ok(verdictOf(logs.some((l) => l.includes(`machine-desktop.${HOST}: signed in with the remembered sign-in (vnc)`))), 'the bridge says it in one line (the kind, never the password)');
  ok(verdictOf(audits.some((a) => a.includes('"verb":"desktop-signin-remember"') && a.includes('"auth":"vnc"'))), 'one audit line: desktop-signin-remember (the kind)');
  const c = await connect(HOST);
  ok(c.json.signin.auto === true && c.json.signin.kept === true, 'connect now says auto');
});

await section('§4 TightVNC — [16] only, and [16, 2]', async () => {
  mWin.st.mode = 'tight';
  let n0 = mWin.seen.length;
  const v = await viewer(HOST);
  ok(v.how === 'hub' && rowsSince(mWin, n0).length === 1 && rowsSince(mWin, n0)[0].type === 16 && rowsSince(mWin, n0)[0].verdict === 'ok', 'a machine offering only Tight (16): the hub speaks its no-tunnel + VNC sub-auth — taken', rowsSince(mWin, n0));
  mWin.st.mode = 'tight2';
  n0 = mWin.seen.length;
  const v2 = await viewer(HOST);
  ok(v2.how === 'hub' && rowsSince(mWin, n0)[0].type === 2 && rowsSince(mWin, n0)[0].verdict === 'ok', '[16, 2]: the hub picks plain VNC auth (2) — taken', rowsSince(mWin, n0));
  mWin.st.mode = 'vnc';
});

await section('§5 a Mac (ARD) and an UltraVNC machine', async () => {
  const c = await connect(MAC);
  ok(c.status === 200 && c.json.auth === 'ard' && c.json.signin.can === true && c.json.signin.kept === false, 'the Mac: auth ard, can', c.json);
  const noName = await api('POST', '/api/desktop/machine-desktop/signin', { host: MAC, password: PWA });
  ok(noName.status === 400 && noName.json.code === 'bad-request', 'ARD without a user name ⇒ 400 (nothing stored)', noName.json);
  const r = await api('POST', '/api/desktop/machine-desktop/signin', { host: MAC, username: 'user ü', password: PWA });
  ok(r.status === 200 && r.json.signin.auth === 'ard' && r.json.signin.auto === true, 'remembered: kind ard, auto', r.json);
  const n0 = mMac.seen.length;
  const v = await viewer(MAC);
  ok(v.how === 'hub' && v.name === 'MAC-A' && rowsSince(mMac, n0)[0].type === 30 && rowsSince(mMac, n0)[0].verdict === 'ok' && rowsSince(mMac, n0)[0].user === 'user ü', 'the hub signs in to the Mac: DH + AES, the machine opened the name and the password — taken', rowsSince(mMac, n0));
  const cu = await connect(ULTRA);
  const ru = await api('POST', '/api/desktop/machine-desktop/signin', { host: ULTRA, username: 'ops', password: PWA });
  ok(cu.status === 200 && cu.json.auth === 'user' && cu.json.signin.can === false && ru.status === 409 && ru.json.code === 'signin_unsupported' && !recordOf()[`desktop-signin/${ULTRA}`], 'an UltraVNC machine (MSLogonII 113): can false — remember ⇒ 409 signin_unsupported, nothing stored', { connect: cu.json && cu.json.signin, remember: ru.json });
  const c33 = await connect(OLD);
  const r33 = await api('POST', '/api/desktop/machine-desktop/signin', { host: OLD, password: PW });
  ok(c33.status === 200 && c33.json.type === 2 && c33.json.signin.can === false && r33.status === 409 && r33.json.code === 'signin_unsupported' && !recordOf()[`desktop-signin/${OLD}`], 'an RFB 3.3 server (it picks VNC auth itself; the gate never answers one): can false — remember ⇒ 409 signin_unsupported, nothing stored (verify r1)', { connect: c33.json && c33.json.signin, remember: r33.json });
});

// ── B-e16b (lane nl-mounts, 主开发 r7231): A MAC's REMEMBERED SIGN-IN, USED ──
const dhOf = (prime) => machineDh(prime).pub;   // a machine's public value (the stand-in's own short-exponent DH: no prime check holds the loop)
/** a copy of the gate the REAL bridge loads (the relay → the relay registry → the bridge, each a copy naming the next) */
function bridgeWithGate(gateSrc, tag) {
  const gateCopy = MUT.write('src/server/rfb-signin.js', gateSrc, tag);
  const relaySrc = fs.readFileSync(path.join(repo, 'src/server/stream-relay-rfb.js'), 'utf8');
  const relayCopy = MUT.write('src/server/stream-relay-rfb.js', editAnchor(relaySrc, "require('./rfb-signin.js')", `require(${JSON.stringify(gateCopy)})`, 'src/server/stream-relay-rfb.js'), tag);
  const regsSrc = fs.readFileSync(path.join(repo, 'src/server/stream-relays.js'), 'utf8');
  const regsCopy = MUT.write('src/server/stream-relays.js', editAnchor(regsSrc, "require('./stream-relay-rfb.js')", `require(${JSON.stringify(relayCopy)})`, 'src/server/stream-relays.js'), tag);
  const dsSrc = fs.readFileSync(path.join(repo, 'src/server/desktop-stream.js'), 'utf8');
  const DSc = MUT.load('src/server/desktop-stream.js', editAnchor(dsSrc, "require('./stream-relays.js')", `require(${JSON.stringify(regsCopy)})`, 'src/server/desktop-stream.js'), tag);
  return DSc.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => access.machineDesktopTarget(id), forwardPicture: (h, p) => access.forwardPicture(h, p) });
}
const GATE_SRC = fs.readFileSync(path.join(repo, 'src/server/rfb-signin.js'), 'utf8');

let bound1024 = null;   // the bound's agreement as §5b's bridge ran it: worked out on this thread, workers started
await section('§5b a CURRENT Mac (512 B) and the bound (1024 B) — signed in by the hub', async () => {
  ok(P512.length === 512 && P1024.length === 1024 && RS.ARD_MAX_KEY === 1024, 'the primes are real (RFC 3526 4096 / 8192 bits, node\'s own groups): 512 and 1024 bytes', { p512: P512.length, p1024: P1024.length });
  // (r7231 (5)) the row a person ALREADY sealed — the release's own shape, written straight into the store — is used as it stands
  const c5 = await connect(MAC5);
  store.setMachineValues('desktop-signin', MAC5, { auth: 'ard', username: 'user ü', password: PWA });
  const s5 = await stateOf(MAC5);
  const n5 = mMac5.seen.length;
  const v5 = await viewer(MAC5);
  ok(c5.status === 200 && c5.json.auth === 'ard' && s5.kept && s5.auto && v5.how === 'hub' && v5.name === 'MAC-5' && rowsSince(mMac5, n5).length === 1 && rowsSince(mMac5, n5)[0].keyLen === 512 && rowsSince(mMac5, n5)[0].verdict === 'ok' && rowsSince(mMac5, n5)[0].user === 'user ü',
    'a current Mac (a 512-byte key): the row sealed as the release sealed it is USED — the hub signs in, the machine opened the name and the password, nothing typed, ONE connection', { state: s5, how: v5.how, rows: rowsSince(mMac5, n5) });
  const cb = await connect(MACB);
  const rb = await api('POST', '/api/desktop/machine-desktop/signin', { host: MACB, username: 'user ü', password: PWA });
  const nb = mMacB.seen.length, agree = ARD_MATH.ardAgree, startedB = RS.ardPool().started; let hereB = 0;
  ARD_MATH.ardAgree = (...a) => { hereB++; return agree(...a); };
  const vb = await viewer(MACB, { ms: 15000 }); ARD_MATH.ardAgree = agree;
  bound1024 = { here: hereB, workers: RS.ardPool().started - startedB };   // (read in §5d: one agreement of this size a run, about a second)
  ok(cb.status === 200 && rb.status === 200 && rb.json.signin.auto === true && vb.how === 'hub' && rowsSince(mMacB, nb)[0].keyLen === 1024 && rowsSince(mMacB, nb)[0].verdict === 'ok', 'the bound (a 1024-byte key): remembered through the route, signed in by the hub', { how: vb.how, rows: rowsSince(mMacB, nb) });
  // RED: the release's cap (256 B) in a copy of the gate the real bridge loads ⇒ the 512 Mac's viewer is asked
  const capped = editAnchor(GATE_SRC, '        if (keyLen > M.ARD_MAX_KEY) return unusable(', '        if (keyLen > 256) return unusable(', 'src/server/rfb-signin.js');
  const real = bridge;
  bridge = bridgeWithGate(capped, 'cap256');
  const nr = mMac5.seen.length;
  const vr = await viewer(MAC5);
  bridge = real;
  const sr = await stateOf(MAC5);
  ok(vr.how === 'asked' && rowsSince(mMac5, nr).length === 2 && rowsSince(mMac5, nr)[0].verdict === 'none' && sr.unusable && sr.unusable.kind === 'key',
    'RED (the release\'s 256-byte cap, in the bridge\'s copy of the gate): the 512 Mac\'s viewer is asked — the remembered sign-in unused (the owner\'s report); the state says so (unusable, key)', { how: vr.how, rows: rowsSince(mMac5, nr), state: sr });
  const again0 = await connect(MAC5);   // the same link: its probe reused — what the hub learned stands (no try per window)
  dms[MAC5] = dmOf(MAC5);
  const again = await connect(MAC5);   // a NEW link: a fresh probe — the learned form is asked again
  const n6 = mMac5.seen.length;
  const v6 = await viewer(MAC5);
  ok(again0.json.signin.cannot === 'key' && again0.json.signin.auto === false && again.status === 200 && again.json.signin.cannot === null && v6.how === 'hub' && (await stateOf(MAC5)).unusable === null, 'the same link keeps the learned form (cannot form, no auto); a NEW link\'s fresh probe forgets it — the real gate signs in again and the «could not be used» is cleared by the success', { again0: again0.json.signin, how: v6.how });
});

await section('§5c THE MACHINE\'s BYTES — judged before any math, each «unusable» by name', async () => {
  const run = async (after, { gateSrc = null } = {}) => {
    const R0 = gateSrc ? MUT.load('src/server/rfb-signin.js', gateSrc, 'nojudge') : RS;
    const ends = [], sent = [];
    const started0 = R0.ardPool().started;
    const g = R0.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer: (b) => sent.push(Buffer.from(b)), toBrowser() { }, onEnd: (v) => ends.push(v) });
    g.fromServer(Buffer.from('RFB 003.008\n')); g.fromServer(Buffer.from([1, 30])); g.fromServer(after);
    await until(() => g.ended, 5000, 10);
    if (!g.ended) g.abort('test over');
    return { end: ends[0] || null, sentAfterType: sent.length - 2, workers: R0.ardPool().started - started0 };
  };
  const ard = (gen, prime, key) => Buffer.concat([gen, u16b(prime.length), prime, key]);
  const G2 = Buffer.from([0, 2]), Y = dhOf(P512);
  const num = (n, len = 512) => { const b = Buffer.alloc(len); let h = n.toString(16); if (h.length % 2) h = '0' + h; const x = Buffer.from(h, 'hex'); x.copy(b, len - x.length); return b; };
  const P = BigInt('0x' + P512.toString('hex'));
  const cases = [
    ['a key length of 0', Buffer.concat([G2, u16b(0)]), 'bytes', /key length of 0/],
    ['a key length past the bound', Buffer.concat([G2, u16b(RS.ARD_MAX_KEY + 1)]), 'key', /past the 1024 bytes/],
    ['a prime of zero', ard(G2, Buffer.alloc(512), Y), 'bytes', /prime is zero or one/],
    ['a prime of one', ard(G2, num(1n), Y), 'bytes', /prime is zero or one/],
    ['an even prime', ard(G2, EVEN512, Y), 'bytes', /prime is even/],
    ['a prime of three', ard(G2, num(3n), num(2n)), 'bytes', /too small/],
    ['a generator of 0', ard(Buffer.from([0, 0]), P512, Y), 'bytes', /generator is 0, 1/],
    ['a generator of 1', ard(Buffer.from([0, 1]), P512, Y), 'bytes', /generator is 0, 1/],
    ['a generator not below the prime', ard(Buffer.from([0, 9]), num(7n), num(3n)), 'bytes', /generator is 0, 1 or not below/],
    ['a public value of 0', ard(G2, P512, Buffer.alloc(512)), 'bytes', /public value is 0, 1/],
    ['a public value of 1', ard(G2, P512, num(1n)), 'bytes', /public value is 0, 1/],
    ['a public value of p − 1', ard(G2, P512, num(P - 1n)), 'bytes', /prime − 1/],
    ['a public value not below the prime', ard(G2, P512, Buffer.from(P512)), 'bytes', /public value is 0, 1, its prime − 1 or not below/],
    ['more bytes than a sign-in needs', Buffer.concat([G2, u16b(1024), Buffer.alloc(70 * 1024, 5)]), 'bytes', /more than a sign-in needs/],
  ];
  const got = [];
  for (const [name, after, kind, re] of cases) { const r = await run(after); got.push({ name, kind: r.end && r.end.kind, why: r.end && r.end.why, sent: r.sentAfterType, workers: r.workers, good: !!(r.end && r.end.code === 'unusable' && r.end.kind === kind && re.test(r.end.why) && r.sentAfterType === 0 && r.workers === 0) }); }
  ok(got.every((g) => g.good), `each of ${cases.length} inputs ends «unusable» by name (its kind), nothing more sent to the machine, NO worker started: ${got.map((g) => g.name).join(' · ')}`, got.filter((g) => !g.good));
  // RED: the judge removed (both of its calls) ⇒ an even prime reaches a worker
  let nj = editAnchor(GATE_SRC, "        const bad = M.ardJudge(bytes);\n        if (bad) return unusable(bad.why, bad.kind);\n", '', 'src/server/rfb-signin.js');
  nj = editAnchor(nj, "    const bad = M.ardJudge(bytes);\n    if (bad) { resolve({ bad }); return; }", '    const bad = null;', 'src/server/rfb-signin.js');
  const red = await run(ard(G2, EVEN512, Y), { gateSrc: nj });
  ok(red.workers === 1, 'RED (the judge removed, a copy): an even prime reaches a worker — the judge is what keeps a device\'s bytes from the math', red);
});

/** this thread's own processor time in ms (null where neither is to be had): a busy machine takes the processor away and never charges for it */
const threadMs = () => {
  if (typeof process.threadCpuUsage === 'function') { const c = process.threadCpuUsage(); return (c.user + c.system) / 1000; }
  try { return Number(fs.readFileSync('/proc/thread-self/schedstat', 'latin1').split(' ')[0]) / 1e6; } catch { return null; }
};
/** ONE handshake as THIS thread sees it, by facts and by its own processor time, never by a clock of the wall: `here` = the agreements it worked out
 *  itself, `workers` = those it started, `oneTurn` = the answer stood before the loop took another turn (promise steps alone never give the loop a turn,
 *  and a worker's answer is an event of the loop) */
async function onThisThread(RSx, bytes) {
  const real = ARD_MATH.ardAgree, started = RSx.ardPool().started; let here = 0, answered = false;
  ARD_MATH.ardAgree = (...a) => { here++; return real(...a); };
  try {
    const c0 = threadMs(), p = RSx.ardResponse(bytes, 'user ü', PWA).finally(() => { answered = true; });
    for (let i = 0; i < 100; i++) await null;
    const oneTurn = answered, r = await p, c1 = threadMs();
    return { ok: Buffer.isBuffer(r) && r.length === 128 + bytes.prime.length, here, workers: RSx.ardPool().started - started, oneTurn, cpuMs: c0 === null || c1 === null ? null : Math.round((c1 - c0) * 10) / 10 };
  } finally { ARD_MATH.ardAgree = real; }
}
await section('§5d THE LOOP — the agreement never holds it', async () => {
  const ask = (prime) => ({ generator: Buffer.from([0, 2]), prime, serverKey: dhOf(prime) });
  const rows = [];
  for (const [label, prime] of [['128', OAKLEY2], ['512', P512]]) rows.push({ label, ...await onThisThread(RS, ask(prime)) });
  // THE CONTROL: the same 512-byte agreement ON the loop (a copy) — the release's road for a current Mac
  const onLoop = MUT.load('src/server/rfb-signin.js', editAnchor(GATE_SRC, "    if (bad) { resolve({ bad }); return; }   // judged before anything starts: no worker for bytes no agreement can use", "    if (bad) { resolve({ bad }); return; }   // judged before anything starts: no worker for bytes no agreement can use\n    { resolve(M.ardAgree(bytes)); return; }   // CONTROL: the agreement on the loop", 'src/server/rfb-signin.js'), 'onloop');
  const ctl = await onThisThread(onLoop, ask(P512));
  console.log(`  measured (this thread's own processor time): ${rows.map((r) => `${r.label} B in its worker ${r.cpuMs} ms`).join(' · ')} · the CONTROL, 512 B on the loop, ${ctl.cpuMs} ms`);
  const offLoop = (r) => r.ok && r.here === 0 && r.workers === 1 && !r.oneTurn;
  ok(rows.every(offLoop) && bound1024 !== null && bound1024.here === 0 && bound1024.workers === 1, 'an agreement is worked out in ONE worker and never on the hub\'s thread, whose loop turns on before the answer: 128 and 512 bytes alone, the bound (1024) as the bridge signed in above', { rows, bound1024 });
  ok(ctl.ok && ctl.here === 1 && ctl.workers === 0 && ctl.oneTurn, 'RED (the agreement on the loop, a copy — the release\'s road): a current Mac\'s 512-byte handshake is worked out on the hub\'s own thread, whole, before its loop takes another turn', ctl);
  if (ctl.cpuMs === null) console.log('  SKIP: this machine tells no thread its own processor time — what the hub\'s thread pays beside a worker was not judged');
  else ok(rows.every((r) => r.cpuMs <= 0.25 * ctl.cpuMs), `…and beside its worker the hub's thread pays at most a quarter of what the same agreement costs it on the loop (${rows.map((r) => r.cpuMs).join(' / ')} of ${ctl.cpuMs} ms, its own processor time)`, { rows, ctl });
});

await section('§5e AT MOST TWO at once, a bound, and the worker sees no secret', async () => {
  const bytes = { generator: Buffer.from([0, 2]), prime: P512, serverKey: dhOf(P512) };
  const small = { generator: Buffer.from([0, 2]), prime: OAKLEY2, serverKey: dhOf(OAKLEY2) };   // how many run at once does not hang on the key's size: the six of the pool's rule are the smallest
  const before = RS.ardPool();
  const asks = [RS.ardKeys(small), RS.ardKeys(small), RS.ardKeys(small)];
  const mid = RS.ardPool();
  const answers3 = await Promise.all(asks);
  for (const a of answers3) if (a.shared) a.shared.fill(0);
  const after = RS.ardPool();
  ok(RS.ARD_IN_FLIGHT === 2 && mid.live === 2 && mid.waiting === 1 && answers3.every((a) => a.pub && a.pub.length === 128) && after.live === 0 && after.started - before.started === 3,
    `three asks at once: ${mid.live} workers run, ${mid.waiting} waits its turn; all three answer; none left running`, { mid, after });
  const noCap = MUT.load('src/server/rfb-signin.js', editAnchor(GATE_SRC, 'const ARD_IN_FLIGHT = 2;', 'const ARD_IN_FLIGHT = 99;', 'src/server/rfb-signin.js'), 'nocap');
  const asksR = [noCap.ardKeys(small), noCap.ardKeys(small), noCap.ardKeys(small)];
  const midR = noCap.ardPool();
  for (const a of await Promise.all(asksR)) if (a.shared) a.shared.fill(0);
  ok(midR.live === 3, 'RED (the cap lifted, a copy): three run at once', midR);
  // a worker silent past its bound ⇒ «unusable» (time); it is ended
  const silent = path.join(root, 'silent-ard-worker.cjs');
  fs.writeFileSync(silent, "require('worker_threads').parentPort.on('message', () => { });\n");
  RS.setArdWorkerFile(silent);
  const ends = [];
  const g = RS.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer() { }, toBrowser() { }, onEnd: (v) => ends.push(v), ardBoundMs: 300 });
  g.fromServer(Buffer.from('RFB 003.008\n')); g.fromServer(Buffer.from([1, 30])); g.fromServer(Buffer.concat([Buffer.from([0, 2]), u16b(512), P512, bytes.serverKey]));
  await until(() => g.ended, 5000, 10);
  const liveAfter = (await until(() => RS.ardPool().live === 0, 3000, 10)) ? 0 : RS.ardPool().live;
  ok(ends[0] && ends[0].code === 'unusable' && ends[0].kind === 'time' && /did not finish within/.test(ends[0].why) && liveAfter === 0, 'a worker silent past its bound ⇒ «unusable» (time) by name; the worker is ended', { end: ends[0], liveAfter });
  // the worker is handed the machine's PUBLIC values only: a spy worker never sees the name or the password
  const spy = path.join(root, 'spy-ard-worker.cjs');
  fs.writeFileSync(spy, "const { parentPort, workerData } = require('worker_threads');\nparentPort.on('message', (msg) => { if (!msg || msg.type !== 'dh') return; const seen = { keys: Object.keys(msg).sort(), bytes: Object.values(msg).filter((v) => v && typeof v.byteLength === 'number').map((v) => Buffer.from(v).toString('latin1')).join(''), workerData: workerData === undefined ? null : workerData, env: Object.values(process.env).join('\\u0000') }; parentPort.postMessage({ type: 'done', bad: { kind: 'other', why: JSON.stringify(seen) } }); });\n");
  RS.setArdWorkerFile(spy);
  const ends2 = [];
  const g2 = RS.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer() { }, toBrowser() { }, onEnd: (v) => ends2.push(v) });
  g2.fromServer(Buffer.from('RFB 003.008\n')); g2.fromServer(Buffer.from([1, 30])); g2.fromServer(Buffer.concat([Buffer.from([0, 2]), u16b(512), P512, bytes.serverKey]));
  await until(() => g2.ended, 5000, 10);
  RS.setArdWorkerFile(null);
  let seen = null; try { seen = JSON.parse(ends2[0].why); } catch { seen = null; }
  const pwBytes = [Buffer.from(PWA, 'utf8').toString('latin1'), Buffer.from('user ü', 'utf8').toString('latin1')];
  ok(seen && JSON.stringify(seen.keys) === JSON.stringify(['g', 'p', 'type', 'y']) && seen.bytes.length === 2 + 512 + 512 && !pwBytes.some((x) => seen.bytes.includes(x)) && seen.workerData === null && seen.env === '',
    'the worker is handed the generator, the prime and the machine\'s public value ONLY — never the name, never the password: not in its message, no workerData, and an EMPTY environment of its own (r7286 (4); a spy worker kept all three)', seen && { keys: seen.keys, n: seen.bytes.length, workerData: seen.workerData, envChars: seen.env.length });
  // a gate that ENDS while its worker computes frees that worker and its turn at once (never its 10 s bound)
  const gateOf = (R0) => { const g0 = R0.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer() { }, toBrowser() { }, onEnd() { } }); g0.fromServer(Buffer.from('RFB 003.008\n')); g0.fromServer(Buffer.from([1, 30])); g0.fromServer(Buffer.concat([Buffer.from([0, 2]), u16b(512), P512, bytes.serverKey])); return g0; };
  RS.setArdWorkerFile(silent);
  const g3 = gateOf(RS);
  const held = RS.ardPool().live;
  g3.abort('the window closed');
  const freed = !!(await until(() => RS.ardPool().live === 0, 1500, 10));
  RS.setArdWorkerFile(null);
  const noCancel = MUT.load('src/server/rfb-signin.js', editAnchor(GATE_SRC, '    if (ardWait) { try { ardWait.cancel(); } catch { } ardWait = null; }', '', 'src/server/rfb-signin.js'), 'nocancel');
  noCancel.setArdWorkerFile(silent);
  const g4 = gateOf(noCancel);
  g4.abort('the window closed');
  const freedR = !!(await until(() => noCancel.ardPool().live === 0, 600, 10));
  noCancel.setArdWorkerFile(null);
  ok(held === 1 && freed && !freedR, `a gate that ends while its worker computes frees it at once (${held} → 0) — RED (no cancel, a copy): the worker keeps its turn past the window`, { held, freed, freedR });
  // the queue's bound (the round's should): two run, eight wait, the eleventh is «busy» by name at once — RED (the bound lifted, a copy): no busy
  RS.setArdWorkerFile(silent);
  const many = Array.from({ length: 11 }, () => RS.ardKeys(bytes, { boundMs: 600 }));
  const midQ = RS.ardPool();
  const answers11 = await Promise.all(many);
  RS.setArdWorkerFile(null);
  const noQ = MUT.load('src/server/rfb-signin.js', editAnchor(GATE_SRC, 'const ARD_QUEUE = 8;', 'const ARD_QUEUE = 99;', 'src/server/rfb-signin.js'), 'noqueue');
  noQ.setArdWorkerFile(silent);
  const manyR = await Promise.all(Array.from({ length: 11 }, () => noQ.ardKeys(bytes, { boundMs: 300 })));
  noQ.setArdWorkerFile(null);
  ok(midQ.live === 2 && midQ.waiting === 8 && answers11.filter((a) => a.bad && a.bad.kind === 'busy').length === 1 && answers11.filter((a) => a.bad && a.bad.kind === 'time').length === 10 && RS.ardPool().live === 0 && !manyR.some((a) => a.bad && a.bad.kind === 'busy'),
    `eleven asks at once: ${midQ.live} run, ${midQ.waiting} wait, the eleventh «busy» by name at once; the rest end by their bound; none left running — RED (the queue's bound lifted): no busy`, { midQ, kinds: answers11.map((a) => a.bad && a.bad.kind) });
  // a SHORT frame: a key length announced, its bytes never all sent ⇒ the gate's own bound ends it «time», no worker started
  const startedS = RS.ardPool().started, endsS = [];
  const gS = RS.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer() { }, toBrowser() { }, onEnd: (v) => endsS.push(v), boundMs: 300 });
  gS.fromServer(Buffer.from('RFB 003.008\n')); gS.fromServer(Buffer.from([1, 30])); gS.fromServer(Buffer.concat([Buffer.from([0, 2]), u16b(512), P512.subarray(0, 10)]));
  await until(() => gS.ended, 3000, 10);
  ok(endsS[0] && endsS[0].kind === 'time' && RS.ardPool().started === startedS, 'a machine that announces a key and never sends it ends «time» by the gate\'s own bound — no worker started', endsS[0]);
  // a worker that EXITS before it answers ⇒ «unusable» (other) by name, its turn handed back
  const exiter = path.join(root, 'exit-ard-worker.cjs');
  fs.writeFileSync(exiter, "require('worker_threads').parentPort.on('message', () => { process.exit(3); });\n");
  RS.setArdWorkerFile(exiter);
  const ex1 = await RS.ardKeys(bytes, { boundMs: 5000 });
  RS.setArdWorkerFile(null);
  const liveX = (await until(() => RS.ardPool().live === 0, 2000, 10)) ? 0 : RS.ardPool().live;
  ok(ex1.bad && ex1.bad.kind === 'other' && /ended without an answer/.test(ex1.bad.why) && liveX === 0, 'a worker that exits before it answers ⇒ «unusable» (other) by name — never a hang, its turn handed back', { bad: ex1.bad, liveX });
  // once the credentials went out, an end without the machine's answer is «unanswered» (sent) — never a plain retry
  const sentTo = [], ends3 = [];
  const g5 = RS.signInGate({ auth: 'ard', username: 'user ü', password: PWA }, { toServer: (b) => sentTo.push(b.length), toBrowser() { }, onEnd: (v) => ends3.push(v), boundMs: 800 });
  g5.fromServer(Buffer.from('RFB 003.008\n')); g5.fromServer(Buffer.from([1, 30]));
  g5.fromServer(Buffer.concat([Buffer.from([0, 2]), u16b(128), OAKLEY2, dhOf(OAKLEY2)]));
  await until(() => g5.ended, 5000, 10);
  ok(ends3[0] && ends3[0].code === 'unusable' && ends3[0].kind === 'unanswered' && ends3[0].sent === true && sentTo.includes(256), 'the credentials went out (256 bytes) and the machine never answered ⇒ «unusable», kind unanswered, sent — the access layer never sends that row again by itself', ends3[0]);
  // the cap holds until the browser answered: a machine that floods after it took the sign-in is cut (false ⇒ the relay closes it)
  const g6 = RS.signInGate({ auth: 'vnc', password: PW }, { toServer() { }, toBrowser() { }, onEnd() { } });
  g6.fromServer(Buffer.from('RFB 003.008\n')); g6.fromServer(Buffer.from([1, 2])); g6.fromServer(crypto.randomBytes(16)); g6.fromServer(Buffer.from([0, 0, 0, 0]));
  const tookIt = g6.ended && !g6.done;
  const okSmall = g6.fromServer(Buffer.alloc(100)), cut = g6.fromServer(Buffer.alloc(70 * 1024));
  ok(tookIt && okSmall === true && cut === false, 'the machine took the sign-in, the browser has not answered yet: its first bytes are held, more than a sign-in needs ⇒ false (the relay closes that upstream)', { tookIt, okSmall, cut });
});

await section('§5f THE STATE THE PAGE WORDS — said, never a refusal, never a loop', async () => {
  const cbad = await connect(MACBAD);
  const rbad = await api('POST', '/api/desktop/machine-desktop/signin', { host: MACBAD, username: 'user ü', password: PWA });
  const n1 = mMacBad.seen.length;
  const v1 = await viewer(MACBAD);
  const s1 = await stateOf(MACBAD);
  const n2 = mMacBad.seen.length, rows1 = n2 - n1;
  const v2 = await viewer(MACBAD);
  const s2 = await stateOf(MACBAD);
  ok(cbad.status === 200 && rbad.status === 200 && v1.how === 'asked' && rows1 === 2 && s1.kept && s1.unusable && s1.unusable.kind === 'bytes' && s1.refused === false && s1.auto === true && s1.can === true && s1.cannot === null
    && v2.how === 'asked' && rowsSince(mMacBad, n2).length === 2 && s2.unusable && s2.unusable.kind === 'bytes',
    'a remembered sign-in the hub could not use (the machine\'s values): the viewer signs in by hand on a fresh connection; the state says unusable (bytes) — NOT a refusal: the next window tries ONCE again (2 connections each, never a loop)', { s1, rows1, rows2: rowsSince(mMacBad, n2).length });
  const cx = await connect(MACX);
  store.setMachineValues('desktop-signin', MACX, { auth: 'ard', username: 'user ü', password: PWA });
  const nx = mMacX.seen.length;
  const vx = await viewer(MACX);
  const sx = await stateOf(MACX);
  const nx2 = mMacX.seen.length, rowsX1 = nx2 - nx;
  const vx2 = await viewer(MACX);
  const rx = await api('POST', '/api/desktop/machine-desktop/signin', { host: MACX, username: 'user ü', password: PWA });
  ok(cx.status === 200 && vx.how === 'asked' && rowsX1 === 2 && sx.cannot === 'key' && sx.can === false && sx.auto === false && sx.unusable && sx.unusable.kind === 'key'
    && vx2.how === 'asked' && rowsSince(mMacX, nx2).length === 1 && rx.status === 409 && rx.json.code === 'signin_unsupported',
    'a key past the hub\'s bound, learned at a try: cannot key · can false · auto false — the next window is NOT tried (ONE plain connection); remember ⇒ 409 signin_unsupported', { sx, rows2: rowsSince(mMacX, nx2).length, rx: rx.json && rx.json.code });
  const cx1 = await connect(MACX);
  dms[MACX] = dmOf(MACX);
  const cx2 = await connect(MACX);
  ok(cx1.json.signin.cannot === 'key' && cx2.json.signin.cannot === null && cx2.json.signin.can === true, 'the same link keeps it (no try per window); a NEW link\'s fresh probe asks the machine again', { same: cx1.json.signin, fresh: cx2.json.signin });
  // «unanswered» (the credentials went out, no answer): the row is never sent again by itself — like a refusal — until remembered anew
  const tg = access.machineDesktopTarget(`machine-desktop.${MAC}`);
  const crU = tg && tg.signIn.take();
  if (tg) tg.signIn.said({ ok: false, code: 'unusable', kind: 'unanswered', sent: true, why: 'the machine never answered the sign-in the hub sent' });
  const sU = await stateOf(MAC);
  const reU = await api('POST', '/api/desktop/machine-desktop/signin', { host: MAC, username: 'user ü', password: PWA });
  ok(!!crU && sU.unusable && sU.unusable.kind === 'unanswered' && sU.auto === false && sU.refused === false && reU.status === 200 && reU.json.signin.auto === true && reU.json.signin.unusable === null,
    'an unanswered sign-in (sent, never answered): the state says so and the hub does NOT send that row again by itself (auto false — the machine may have counted it); remembered anew ⇒ auto again', { sU, re: reU.json && reU.json.signin });
  // RED (the release's said(): an «unusable» never remembered, a form never learned — a copy of the access layer beside the real
  // one, over the same store): the past-bound Mac's state promises auto and offers the tick, and EVERY window tries the form again
  const ACC_SRC = fs.readFileSync(path.join(repo, 'src/server/desktop-access.js'), 'utf8');
  const AR = MUT.load('src/server/desktop-access.js', editAnchor(ACC_SRC, "      if (v.code === 'unusable' && taken != null) {", '      if (false) {', 'src/server/desktop-access.js'), 'release-said');
  const accessR = AR.create({ hosts: { ...hosts, onRemoved: () => () => { } }, install: false, tmpBase: root, integrations: store, log: quiet, probeMs: 3000 });
  const bridgeR = DS.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => accessR.machineDesktopTarget(id), forwardPicture: (h, p) => accessR.forwardPicture(h, p) });
  await accessR.openMachineDesktop(MACX);
  const realB = bridge; bridge = bridgeR;
  const nR = mMacX.seen.length;
  const vR1 = await viewer(MACX), vR2 = await viewer(MACX);
  bridge = realB;
  const sR = accessR.signinsView(MACX).signin;
  try { accessR.shutdown(); } catch { }
  ok(vR1.how === 'asked' && vR2.how === 'asked' && rowsSince(mMacX, nR).length === 4 && !sR.unusable && sR.cannot === null && sR.can === true && sR.auto === true,
    'RED (the release\'s said(), a copy of the access layer): nothing remembered — the state still promises auto, the tick stays offered, and EVERY window tries the form again (2 connections each)', { sR, rows: rowsSince(mMacX, nR).length });
  for (const h of [MACX, MACBAD, MAC5, MACB]) store.clearMachineValues('desktop-signin', h);   // the later sections meet the rows they meet today
});

await section('§5g «REFUSED» OUTLIVES A START OF THE HUB — the marks file (B-e16b\'s follow)', async () => {
  const SW = require(path.join(repo, 'src/store-writer.js'));
  const W = SW.create({ log: quiet });
  const mR = MACHINES[WINR].m;
  const layerOf = (dir, AA = A, o = {}) => AA.create({ hosts: { ...hosts, onRemoved: () => () => { } }, install: false, tmpBase: root, integrations: store, log: o.log || quiet, probeMs: 3000, dataDir: dir, writer: W, ...o });
  const viaLayer = async (L, fn) => { const realB = bridge; bridge = DS.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => L.machineDesktopTarget(id), forwardPicture: (h, p) => L.forwardPicture(h, p) }); try { return await fn(); } finally { bridge = realB; } };
  const MF = 'desktop-signin-marks.json';
  // ACROSS A START: the row sealed FIRST (before both layers start), then a layer refused, stopped; the next one reads the file
  const dR = path.join(root, 'marks-a'); fs.mkdirSync(dR, { recursive: true });
  mR.st.password = PWR;
  store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR });
  await sleep(5);
  const LA = layerOf(dR); await LA.marksRead(); await LA.openMachineDesktop(WINR);
  mR.st.password = PWR2;   // the password changed on the machine
  const nA = mR.seen.length;
  const vA = await viaLayer(LA, () => viewer(WINR));
  const durableA = await W.durable(path.join(dR, MF));
  const fileA = (() => { try { return JSON.parse(fs.readFileSync(path.join(dR, MF), 'utf8')); } catch { return null; } })();
  try { LA.shutdown(); } catch { }
  const LB = layerOf(dR); await LB.marksRead(); await LB.openMachineDesktop(WINR);
  const nB = mR.seen.length;
  const vB = await viaLayer(LB, () => viewer(WINR));
  const sB = LB.signinsView(WINR).signin;
  ok(vA.how === 'asked' && mR.seen.slice(nA).some((r) => r.verdict === 'refused') && durableA && fileA && fileA.v === 1 && fileA.marks[WINR] && fileA.marks[WINR].mark === 'refused' && !JSON.stringify(fileA).includes(PWR)
    && vB.how === 'asked' && mR.seen.slice(nB).length === 1 && mR.seen.slice(nB)[0].verdict === 'none' && sB.refused === true && sB.auto === false && LB.signinMarksState().state === 'read',
    'ACROSS A START: refused once (the mark landed in data/desktop-signin-marks.json through the store writer, no value in it); the NEXT layer over the same folder does NOT send that row — the machine sees no second wrong try (one plain connection), the state says refused', { vA: vA.how, vB: vB.how, rowsB: mR.seen.slice(nB), file: fileA && fileA.marks });
  // a new sign-in clears it — the file follows, and the next start tries again
  const rem = LB.rememberSignin(WINR, { password: PWR2 });
  await W.durable(path.join(dR, MF));
  try { LB.shutdown(); } catch { }
  const LC = layerOf(dR); await LC.marksRead(); await LC.openMachineDesktop(WINR);
  const nC = mR.seen.length;
  const vC = await viaLayer(LC, () => viewer(WINR));
  await W.durable(path.join(dR, MF));
  const fileC = (() => { try { return JSON.parse(fs.readFileSync(path.join(dR, MF), 'utf8')); } catch { return null; } })();   // r7427 (4): a good reply clears its «sent» mark in the file
  ok(rem && rem.refused === false && vC.how === 'hub' && mR.seen.slice(nC).some((r) => r.verdict === 'ok') && !!fileC && !fileC.marks[WINR], 'a person\'s NEW sign-in clears the mark (the file follows): the next start signs in by itself again', { vC: vC.how });
  // unanswered the same: never sent again by itself across a start
  const tgC = LC.machineDesktopTarget(`machine-desktop.${WINR}`);
  const crC = tgC.signIn.take();
  tgC.signIn.said({ ok: false, code: 'unusable', kind: 'unanswered', sent: true, why: 'the machine never answered the sign-in the hub sent' });
  await W.durable(path.join(dR, MF));
  try { LC.shutdown(); } catch { }
  const LD = layerOf(dR); await LD.marksRead(); await LD.openMachineDesktop(WINR);
  const sD = LD.signinsView(WINR).signin;
  const nD = mR.seen.length;
  const vD = await viaLayer(LD, () => viewer(WINR));
  ok(!!crC && sD.unusable && sD.unusable.kind === 'unanswered' && sD.auto === false && vD.how === 'asked' && mR.seen.slice(nD).length === 1, '«unanswered» across a start: not sent again by itself (one plain connection), the state says so', { sD, vD: vD.how });
  LD.rememberSignin(WINR, { password: PWR2 }); await W.durable(path.join(dR, MF)); try { LD.shutdown(); } catch { }
  // RED: memory-only marks (a copy: no marks file) — the next layer sends the refused row once more
  const ACC = fs.readFileSync(path.join(repo, 'src/server/desktop-access.js'), 'utf8');
  const AM = MUT.load('src/server/desktop-access.js', editAnchor(ACC, '  const marksFile = dataDir ? path.join(dataDir, MARKS_FILE) : null;', '  const marksFile = null;', 'src/server/desktop-access.js'), 'memonly');
  const dM = path.join(root, 'marks-m'); fs.mkdirSync(dM, { recursive: true });
  const LM1 = layerOf(dM, AM); await LM1.openMachineDesktop(WINR);
  mR.st.password = PWR;   // the row holds PWR2: refused
  await viaLayer(LM1, () => viewer(WINR));
  try { LM1.shutdown(); } catch { }
  const LM2 = layerOf(dM, AM); await LM2.openMachineDesktop(WINR);
  const nM = mR.seen.length;
  await viaLayer(LM2, () => viewer(WINR));
  ok(mR.seen.slice(nM).some((r) => r.verdict === 'refused'), 'RED (memory-only marks, a copy — the release\'s): after a start the refused row is sent AGAIN (the machine counts a second wrong try)', mR.seen.slice(nM));
  try { LM2.shutdown(); } catch { }
  // NOT READ: a torn file — no row sealed before the start is sent by itself; the file held in place; one journal line
  const dT = path.join(root, 'marks-t'); fs.mkdirSync(dT, { recursive: true });
  const TORN = '{"v":1,"marks":{"win-r":{"row":';
  fs.writeFileSync(path.join(dT, MF), TORN);
  store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR });   // the machine's own password: it WOULD work
  await sleep(5);
  const tLog = [];
  const LT = layerOf(dT, A, { log: { log: () => { }, warn: (...a) => tLog.push(a.join(' ')), error: () => { }, info: () => { } } }); await LT.marksRead(); await LT.openMachineDesktop(WINR);
  const sT = LT.signinsView(WINR).signin;
  const nT = mR.seen.length;
  const vT = await viaLayer(LT, () => viewer(WINR));
  ok(LT.signinMarksState().state === 'held' && sT.auto === false && sT.unusable && sT.unusable.kind === 'held' && vT.how === 'asked' && mR.seen.slice(nT).length === 1 && fs.readFileSync(path.join(dT, MF), 'utf8') === TORN && tLog.filter((l) => l.includes('NOT READ')).length === 1,
    'NOT READ (a torn marks file): «not read», never «no marks» — the row sealed before the start is NOT sent by itself (one plain connection), the state says held, ONE journal line, the file byte-identical', { state: LT.signinMarksState(), sT, vT: vT.how, said: tLog.length });
  // a person's NEW sign-in in this life works as always (its marks in memory); the held file is never written over
  const remT = LT.rememberSignin(WINR, { password: PWR });
  const nT2 = mR.seen.length;
  const vT2 = await viaLayer(LT, () => viewer(WINR));
  ok(remT.kept === true && remT.auto === false && vT2.how === 'asked' && mR.seen.slice(nT2).length === 1 && fs.readFileSync(path.join(dT, MF), 'utf8') === TORN, 'a person\'s NEW sign-in while the file is not read is SEALED, and still no sign-in goes out by itself (主开发 r7427 (2): the next window asks — one plain connection); the held file is still byte-identical', { remT, vT2: vT2.how });
  // «Forget sign-in» sets the held file aside BY NAME; the marks are read anew (none)
  LT.forgetSignin(WINR);
  await until(() => LT.signinMarksState().state === 'read', 3000, 10);
  const aside = fs.readdirSync(dT).filter((f) => f.startsWith(MF + '.not-read-'));
  await W.durable(path.join(dT, MF));
  const liveT = (() => { try { return JSON.parse(fs.readFileSync(path.join(dT, MF), 'utf8')); } catch { return null; } })();   // absent, or the fresh marks the store now holds
  ok(LT.signinMarksState().state === 'read' && aside.length === 1 && fs.readFileSync(path.join(dT, aside[0]), 'utf8') === TORN && (liveT === null || (liveT.v === 1 && !liveT.marks[WINR])), `a person's «Forget sign-in» sets the held file aside BY NAME (${aside[0] || 'none'}) and the marks start empty (the live file ${liveT ? 'fresh' : 'absent'})`, { aside, state: LT.signinMarksState(), liveT });
  try { LT.shutdown(); } catch { }
  const dS = path.join(root, 'marks-s'); fs.mkdirSync(dS, { recursive: true });
  fs.writeFileSync(path.join(dS, MF), JSON.stringify({ v: 2, marks: {} }));
  store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);
  const LS = layerOf(dS); await LS.marksRead();
  ok(LS.signinMarksState().state === 'held', 'another SHAPE (v 2) is «not read» too — never taken for «no marks»', LS.signinMarksState());
  try { LS.shutdown(); } catch { }
  // THE READ OFF THE LOOP: a window opened BEFORE the read landed sends nothing; after it lands the hub signs in
  const dO = path.join(root, 'marks-o'); fs.mkdirSync(dO, { recursive: true });
  let land = null; const gate = new Promise((r) => { land = r; });
  store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);
  const LO = layerOf(dO, A, { readMarks: () => gate.then(() => JSON.stringify({ v: 1, marks: {} })) });
  await LO.openMachineDesktop(WINR);
  const stBefore = LO.signinMarksState().state;
  const nO = mR.seen.length;
  const vO = await viaLayer(LO, () => viewer(WINR));
  const rowsO = mR.seen.slice(nO).length;
  land(); await LO.marksRead();
  const nO2 = mR.seen.length;
  const vO2 = await viaLayer(LO, () => viewer(WINR));
  ok(stBefore === 'reading' && vO.how === 'asked' && rowsO === 1 && LO.signinMarksState().state === 'read' && vO2.how === 'hub' && mR.seen.slice(nO2).some((r) => r.verdict === 'ok'),
    'THE READ OFF THE LOOP: a window opened BEFORE the read landed sends nothing (one plain connection, the dialog); once it lands the hub signs in by itself', { stBefore, vO: vO.how, rowsO, vO2: vO2.how });
  try { LO.shutdown(); } catch { }
  // THE FRESH READ's ROUND (B-e16b's follow). A scripted read: each call answers the next code (a failure) or the next function's promise
  const errOf = (code) => Object.assign(new Error(`a read failed (${code})`), { code });
  const scripted = (codes) => { let n = 0; const f = () => { const c = codes[Math.min(n, codes.length - 1)]; n++; return typeof c === 'function' ? c() : Promise.reject(errOf(c)); }; f.count = () => n; return f; };
  // A FAILED READ, THEN «NOT THERE»: read ONCE MORE before «no marks» (a storage coming back answers ENOENT first)
  const dE = path.join(root, 'marks-e'); fs.mkdirSync(dE, { recursive: true });
  store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);   // sealed before the layer: its marks unknown
  const readE = scripted(['EIO', 'ENOENT', 'ENOENT']);
  const LE = layerOf(dE, A, { readMarks: readE, marksPace: () => 0 }); await LE.marksRead(); await LE.openMachineDesktop(WINR);
  const stE1 = LE.signinMarksState().state;
  const nE = mR.seen.length;
  const vE1 = await viaLayer(LE, () => viewer(WINR)); await LE.marksRead();   // its take read again: «not there» ONCE
  const stE2 = LE.signinMarksState().state;
  const vE2 = await viaLayer(LE, () => viewer(WINR)); await LE.marksRead();   // its take read again: «not there» TWICE
  const stE3 = LE.signinMarksState().state;
  const rowsE = mR.seen.slice(nE).length;
  const vE3 = await viaLayer(LE, () => viewer(WINR));
  ok(stE1 === 'held' && vE1.how === 'asked' && stE2 === 'held' && vE2.how === 'asked' && rowsE === 2 && stE3 === 'read' && readE.count() === 3 && vE3.how === 'hub',
    'A FAILED READ, THEN «NOT THERE»: one «not there» right after a failed read is NOT «no marks» — still held, the window asks (one plain connection each); «not there» again ⇒ read (none), and the hub signs in', { stE1, stE2, stE3, vE1: vE1.how, vE2: vE2.how, vE3: vE3.how, rowsE, reads: readE.count() });
  try { LE.shutdown(); } catch { }
  // FORGET WHILE A READ IS IN FLIGHT: the file set aside, read anew; the old read's late answer is never used
  const forgetScene = async (AA, dir) => {
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MF), TORN);   // the real file a person's Forget sets aside (the reads are the seam's)
    store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);
    let landOld = null; const oldBytes = new Promise((r) => { landOld = r; }).then(() => TORN);
    const rd = scripted(['EIO', () => oldBytes, 'ENOENT']);
    const L = layerOf(dir, AA, { readMarks: rd, marksPace: () => 0 }); await L.marksRead(); await L.openMachineDesktop(WINR);
    const held0 = L.signinMarksState().state;
    await viaLayer(L, () => viewer(WINR));   // its take reads again — that read waits (the old file's bytes, later)
    L.forgetSignin(WINR);
    await until(() => L.signinMarksState().state === 'read' && rd.count() === 3, 3000, 10);
    const afterAside = L.signinMarksState().state;
    landOld(); await oldBytes; await new Promise((r) => setImmediate(r));   // the old read is judged in promise steps only: every one runs before the loop's next phase
    const r = { held0, afterAside, after: L.signinMarksState().state, aside: fs.readdirSync(dir).filter((f) => f.startsWith(MF + '.not-read-')).length, reads: rd.count() };
    try { L.shutdown(); } catch { }
    return r;
  };
  const fG = await forgetScene(A, path.join(root, 'marks-g'));
  ok(fG.held0 === 'held' && fG.afterAside === 'read' && fG.after === 'read' && fG.aside === 1 && fG.reads === 3,
    'FORGET WHILE A READ IS IN FLIGHT: the held file set aside by name and read anew (none); the old read\'s late answer (the torn bytes) is never used — the marks stay read', fG);
  const AG = MUT.load('src/server/desktop-access.js', editAnchor(ACC, '      if (gen !== marks.gen) return;   // a read of a file set aside since: never used', '      if (false) return;', 'src/server/desktop-access.js'), 'nogen');
  const fGR = await forgetScene(AG, path.join(root, 'marks-gr'));
  ok(fGR.afterAside === 'read' && fGR.after === 'held', 'RED (no generation — a copy): the old read lands after the set-aside and holds the marks again, on bytes of a file no longer there', fGR);
  // A ROW THIS LIFE DID NOT SEAL is judged by the marks, whatever its time says (a clock behind at a start makes a row of a previous life look new)
  const clockScene = async (AA, dir) => {
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MF), TORN);
    const L = layerOf(dir, AA); await L.marksRead(); await L.openMachineDesktop(WINR);
    await sleep(5);
    store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR });   // stamped AFTER this layer's start, not sealed by it
    const n = mR.seen.length;
    const v = await viaLayer(L, () => viewer(WINR));
    const sv = L.signinsView(WINR).signin;
    const r = { state: L.signinMarksState().state, how: v.how, rows: mR.seen.slice(n).length, unusable: sv.unusable };
    try { L.shutdown(); } catch { }
    return r;
  };
  const kK = await clockScene(A, path.join(root, 'marks-k'));
  ok(kK.state === 'held' && kK.how === 'asked' && kK.rows === 1 && !!kK.unusable && kK.unusable.kind === 'held',
    'A ROW THIS LIFE DID NOT SEAL (stamped after the start) is NOT sent by itself while the marks are not read — the hub notes the rows it seals, it never compares clocks', kK);
  const AK = MUT.load('src/server/desktop-access.js', editAnchor(ACC, "  const marksAllow = () => marks.state === 'read';", "  const marksAllow = () => true;", 'src/server/desktop-access.js'), 'notreadallows');
  const kR = await clockScene(AK, path.join(root, 'marks-kr'));
  ok(kR.state === 'held' && kR.how === 'asked' && kR.rows === 2 && !!kR.unusable && kR.unusable.kind === 'other',
    'RED (the guard cut — a copy: a row allowed while the marks are not read): the hub STARTS its own sign-in (two connections) — and the held file refuses its «sent» mark, so nothing reaches the machine (r7427 (1): the writer\'s refusal of a held file, the second guard) and the dialog asks', kR);
  // A READ THAT NEVER ANSWERS: said once and held past its bound (a person's Forget may then set the file aside)
  const hLog = [];
  const dH = path.join(root, 'marks-h'); fs.mkdirSync(dH, { recursive: true });
  const LH = layerOf(dH, A, { readMarks: () => new Promise(() => { }), marksBoundMs: 20, log: { log: () => { }, warn: (...a) => hLog.push(a.join(' ')), error: () => { }, info: () => { } } });
  const stH0 = LH.signinMarksState().state;
  await until(() => LH.signinMarksState().state === 'held', 3000, 10);
  const mH = LH.signinMarksState();
  ok(stH0 === 'reading' && mH.state === 'held' && String(mH.why || '').includes('no answer') && hLog.filter((l) => l.includes('NOT READ')).length === 1,
    'A READ THAT NEVER ANSWERS: held past its bound and said ONCE in the journal (its late answer would be used when it came)', { stH0, mH, said: hLog.length });
  try { LH.shutdown(); } catch { }
  // ── 主开发 r7427 (1): THE MARK IS ON DISK BEFORE THE SIGN-IN LEAVES. The stand-in machine RECEIVES the sign-in and holds its
  // answer; at that very instant the leg copies the data folder (the hub «dies» there: what a start would find), and a layer
  // over the copy opens the next window. RED: a copy whose gate is handed no `sending` (the mark noted only after the wait)
  const killScene = async (AA, dir) => {
    const snap = dir + '-at-the-send'; fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(snap, { recursive: true });
    mR.st.password = PWR; store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);
    const L1 = layerOf(dir, AA); await L1.marksRead(); await L1.openMachineDesktop(WINR);
    let atSend = null;
    mR.st.holdReply = true;
    mR.st.onHeld = () => { try { atSend = fs.readFileSync(path.join(dir, MF), 'utf8'); fs.writeFileSync(path.join(snap, MF), atSend); } catch { atSend = ''; } };
    const n1 = mR.seen.length;
    const pend = viaLayer(L1, () => viewer(WINR));
    const got = await until(() => mR.seen.slice(n1).some((r) => r.verdict === 'held'), 8000, 10);
    mR.st.holdReply = false; mR.st.onHeld = null; mR.releaseHeld();   // the answer never comes: the gate ends «unanswered», the window asks
    const v1 = await pend;
    try { L1.shutdown(); } catch { }
    const L2 = layerOf(snap, AA); await L2.marksRead(); await L2.openMachineDesktop(WINR);
    const n2 = mR.seen.length;
    const v2 = await viaLayer(L2, () => viewer(WINR));
    const rows2 = mR.seen.slice(n2);
    const r = { got: !!got, atSend: (() => { try { return JSON.parse(atSend).marks[WINR] || null; } catch { return null; } })(), v1: v1.how, v2: v2.how, rows2: rows2.map((x) => x.verdict), state2: L2.signinsView(WINR).signin };
    try { L2.shutdown(); } catch { }
    return r;
  };
  const kS = await killScene(A, path.join(root, 'marks-kill'));
  const rowNow = store.machineView('desktop-signin', WINR).updatedAt;
  ok(kS.got && kS.atSend && kS.atSend.mark === 'sent' && kS.atSend.row === rowNow && kS.v2 === 'asked' && kS.rows2.length === 1 && kS.rows2[0] === 'none' && kS.state2.auto === false && !!kS.state2.unusable && kS.state2.unusable.kind === 'unanswered',
    `THE MARK IS ON DISK BEFORE THE SIGN-IN LEAVES (主开发 r7427 (1)): at the instant the machine received it the file already held «sent» for that row; a start from that instant sends NOTHING (one plain connection, the dialog) — the row is treated as unanswered`, kS);
  const AS = MUT.load('src/server/desktop-access.js', editAnchor(ACC, "sending: () => markSending(hostId, taken), ", '', 'src/server/desktop-access.js'), 'nosending');
  const kSr = await killScene(AS, path.join(root, 'marks-kill-r'));
  ok(kSr.got && !kSr.atSend && kSr.v2 === 'hub' && kSr.rows2.some((x) => x === 'ok'),
    'RED (the mark after the wait — a copy with no `sending`): at the send the file held nothing for that row, and a start from that instant SENDS it again (the machine counts one more try)', kSr);
  // ── r7427 (3): FORGET ON ONE MACHINE MUST NOT RELEASE ANOTHER's MARK — the held file aside, every OTHER kept row gets the careful
  // mark (written when the read lands: the OWED write, r7427 (4)); REDs: no careful mark (a copy); the owed write cut (a copy)
  const mO = MACHINES[WINO].m;
  const asideScene = async (AA, dir) => {
    fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, MF), TORN);
    store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR });
    store.setMachineValues('desktop-signin', WINO, { auth: 'vnc', username: '', password: PWR }); await sleep(5);
    const L = layerOf(dir, AA); await L.marksRead(); await L.openMachineDesktop(WINO);
    const held0 = L.signinMarksState().state;
    L.forgetSignin(WINR);
    await until(() => L.signinMarksState().state === 'read', 3000, 10);
    await W.durable(path.join(dir, MF));
    const file = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, MF), 'utf8')); } catch { return null; } })();
    const nO = mO.seen.length;
    const vO = await viaLayer(L, () => viewer(WINO));
    const st = L.signinsView(WINO).signin;
    const r = { held0, mark: file && file.marks[WINO] ? file.marks[WINO].mark : null, mode: (() => { try { return (fs.statSync(path.join(dir, MF)).mode & 0o777).toString(8); } catch { return null; } })(), vO: vO.how, rowsO: mO.seen.slice(nO).length, kind: st.unusable && st.unusable.kind, auto: st.auto };
    try { L.shutdown(); } catch { }
    return r;
  };
  const aO = await asideScene(A, path.join(root, 'marks-aside'));
  ok(aO.held0 === 'held' && aO.mark === 'aside' && aO.vO === 'asked' && aO.rowsO === 1 && aO.kind === 'held' && aO.auto === false && aO.mode === '600',
    `FORGET ON ONE MACHINE never releases ANOTHER's mark: the held file set aside, the other machine's kept row gets the careful mark («${aO.mark}», written when the read landed — the file's mode ${aO.mode}), its next window ASKS («not using the remembered sign-in for now»)`, aO);
  const AO1 = MUT.load('src/server/desktop-access.js', editAnchor(ACC, "        signinUnusable.set(h, { row, kind: 'held' }); markedAt(h); marks.owed = true;", '', 'src/server/desktop-access.js'), 'nocareful');
  const AO2 = MUT.load('src/server/desktop-access.js', editAnchor(ACC, '    if (owed) saveMarks();\n', '', 'src/server/desktop-access.js'), 'noowed');
  const aO1 = await asideScene(AO1, path.join(root, 'marks-aside-r1')), aO2 = await asideScene(AO2, path.join(root, 'marks-aside-r2'));
  ok(aO1.mark === null && aO1.vO === 'hub' && aO2.mark === null,
    `REDs (copies): no careful mark — the other machine's row is SENT by itself after another machine's Forget (${aO1.vO}); the owed write cut — the careful mark never reaches the file (${aO2.mark})`, { aO1, aO2 });
  // ── r7427 (4): AN UNPAIRING DROPS THAT MACHINE's MARK FROM THE FILE (a refusal marked, then the machine unpaired). RED: its clear cut
  const unpairScene = async (AA, dir) => {
    fs.mkdirSync(dir, { recursive: true });
    mR.st.password = PWR2; store.setMachineValues('desktop-signin', WINR, { auth: 'vnc', username: '', password: PWR }); await sleep(5);   // refused
    let removed = null;
    const L = layerOf(dir, AA, { hosts: { ...hosts, onRemoved: (fn) => { removed = fn; return () => { }; } } }); await L.marksRead(); await L.openMachineDesktop(WINR);
    await viaLayer(L, () => viewer(WINR)); await W.durable(path.join(dir, MF));
    const before = JSON.parse(fs.readFileSync(path.join(dir, MF), 'utf8')).marks[WINR];
    if (removed) removed(WINR);
    await W.durable(path.join(dir, MF));
    const after = JSON.parse(fs.readFileSync(path.join(dir, MF), 'utf8')).marks[WINR] || null;
    try { L.shutdown(); } catch { }
    mR.st.password = PWR;
    return { before: before && before.mark, after: after && after.mark };
  };
  const uP = await unpairScene(A, path.join(root, 'marks-unpair'));
  const AU = MUT.load('src/server/desktop-access.js', editAnchor(ACC, '    signinRefused.delete(hostId); signinUnusable.delete(hostId); marks.sent.delete(hostId); clearedMark(hostId);', '    signinRefused.delete(hostId); signinUnusable.delete(hostId); marks.sent.delete(hostId);', 'src/server/desktop-access.js'), 'unpairkeeps');
  const uPr = await unpairScene(AU, path.join(root, 'marks-unpair-r'));
  ok(uP.before === 'refused' && uP.after === null && uPr.before === 'refused' && uPr.after === 'refused',
    `AN UNPAIRING drops that machine's mark from the file (${uP.before} → ${uP.after}) — RED (its clear cut, a copy): the mark stays (${uPr.after})`, { uP, uPr });
  store.clearMachineValues('desktop-signin', WINO);
  store.clearMachineValues('desktop-signin', WINR);
  try { await W.stop(); } catch { }
});

await section('§6 WRONG — the password changed on the machine', async () => {
  const before = recordOf()[`desktop-signin/${HOST}`];
  mWin.st.password = PW2;
  let n0 = mWin.seen.length;
  const v = await viewer(HOST);
  const rows = rowsSince(mWin, n0);
  ok(rows.length === 2 && rows[0].verdict === 'refused' && rows[0].type === 2 && rows[1].verdict === 'none', 'the hub\'s try was refused, then ONE fresh connection the person signs in on', rows);
  ok(v.how === 'asked' && JSON.stringify(v.types) === '[2]' && !v.bytes.includes(Buffer.from('Authentication failed')), 'the viewer meets the machine\'s own sign-in — nothing of the refused connection reached it', { how: v.how, types: v.types });
  const s = await stateOf(HOST);
  ok(gateOfGuard(s) && s.kept === true && s.refused === true && s.auto === false && JSON.stringify(recordOf()[`desktop-signin/${HOST}`]) === JSON.stringify(before), 'GET says refused · kept — the row is untouched (a failure clears nothing)', s);
  ok(verdictOf(logs.some((l) => l.includes('the remembered sign-in was refused (Authentication failed)'))), 'the bridge names the refusal (the machine\'s own reason)');
  n0 = mWin.seen.length;
  const v2 = await viewer(HOST);
  ok(v2.how === 'asked' && rowsSince(mWin, n0).length === 1 && rowsSince(mWin, n0)[0].verdict === 'none', 'the next window is NOT tried again (a machine\'s lockout counts failures): ONE plain connection', rowsSince(mWin, n0));
  n0 = mWin.seen.length;
  const v3 = await viewer(HOST, { password: PW2 });
  ok(v3.how === 'typed' && rowsSince(mWin, n0)[0].verdict === 'ok', 'the person types the new password: taken', v3.how);
  const r = await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW2 });
  ok(r.json.signin.refused === false && r.json.signin.auto === true, 'remembered anew: refused cleared, auto again', r.json.signin);
  n0 = mWin.seen.length;
  const v4 = await viewer(HOST);
  ok(v4.how === 'hub' && rowsSince(mWin, n0).length === 1 && rowsSince(mWin, n0)[0].verdict === 'ok', 'the hub signs in with the new one', rowsSince(mWin, n0));
});

await section('§7 LOCKED vault', async () => {
  const lk = eng.lock('test');
  const s = await stateOf(HOST);
  ok(gateOfGuard(lk.ok) && s.locked === true && s.kept === true && s.auto === false, 'locked: the state says locked · kept · not auto', s);
  const n0 = mWin.seen.length;
  const v = await viewer(HOST);
  ok(v.how === 'asked' && rowsSince(mWin, n0).length === 1 && rowsSince(mWin, n0)[0].verdict === 'none', 'the viewer meets the machine\'s own sign-in (the hub opened nothing)', rowsSince(mWin, n0));
  const file0 = fs.readFileSync(path.join(dataDir, 'integrations.json'));
  const r = await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW });
  ok(r.status === 409 && r.json.code === 'vault_locked' && Buffer.compare(file0, fs.readFileSync(path.join(dataDir, 'integrations.json'))) === 0, 'remember ⇒ 409 vault_locked; integrations.json byte-identical (nothing stored)', r.json);
  const f = await api('POST', '/api/desktop/machine-desktop/signin/forget', { host: MAC });
  ok(f.status === 200 && f.json.signin.kept === false && !recordOf()[`desktop-signin/${MAC}`], 'forget works while the vault is locked (nothing is opened)', f.json);
  const ul = await eng.unlock(VAULT_PW);
  const r2 = await api('POST', '/api/desktop/machine-desktop/signin', { host: MAC, username: 'user ü', password: PWA });
  ok(gateOfGuard(ul.ok) && r2.status === 200 && r2.json.signin.auto === true, 'unlock ⇒ remember works again', r2.json);
});

await section('§8 forget + UNPAIR', async () => {
  const f = await api('POST', '/api/desktop/machine-desktop/signin/forget', { host: HOST });
  const n0 = mWin.seen.length;
  const v = await viewer(HOST);
  ok(f.json.signin.kept === false && !recordOf()[`desktop-signin/${HOST}`] && v.how === 'asked' && rowsSince(mWin, n0).length === 1, 'forget ⇒ the row gone; the next viewer is asked', f.json.signin);
  ok(verdictOf(audits.some((a) => a.includes('"verb":"desktop-signin-forget"'))), 'one audit line: desktop-signin-forget');
  store.setMachineValues('remoteapp', MAC, { user: 'user', password: PWA });
  ok(!!recordOf()[`desktop-signin/${MAC}`] && !!recordOf()[`remoteapp/${MAC}`] && removedFns.length === 1, 'before the unpair: the Mac has a desktop sign-in and a RemoteApp sign-in; the access layer listens for removals');
  removedFns[0](MAC);
  ok(!recordOf()[`desktop-signin/${MAC}`] && !recordOf()[`remoteapp/${MAC}`], 'UNPAIR: both of the machine\'s sealed sign-ins are forgotten', Object.keys(recordOf()));
  ok(gateOfGuard(audits.some((a) => a.includes('"verb":"desktop-signin-forget"') && a.includes('"why":"unpaired"'))) && verdictOf(audits.some((a) => a.includes('"verb":"remoteapp-forget"') && a.includes('"why":"unpaired"'))), 'each said in the audit (why: unpaired)');
  fs.mkdirSync(path.join(root, 'hm'), { recursive: true });
  const hm = new HostManager({ dataDir: path.join(root, 'hm') });
  const got = [];
  hm.onRemoved((id) => got.push(id));
  const id = hm.add({ name: 'pc', user: 'u', host: '127.0.0.9' });
  await hm.remove(id);   // the B-f276 remainder (主开发 04:33Z (2b)): the listeners hear it once hosts.json carries the removal
  ok(got.length === 1 && got[0] === id, 'the REAL HostManager calls its removal listeners with the machine\'s id', got);
});

await section('§9 THE SINKS — every password used, nowhere but the sealed row and the machine\'s handshake', async () => {
  const files = [];
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else files.push(p); } };
  walk(dataDir);
  const look = (what, text) => { const hits = SECRETS.filter((s) => String(text).includes(s)); ok(hits.length === 0, `${what}: no password`, hits.length ? `${hits.length} hit(s)` : undefined); };
  look(`every route answer (${answers.length})`, answers.join('\n'));
  look(`the console (${said.length} lines)`, said.join('\n'));
  look(`the logs (${logs.length} lines)`, logs.join('\n'));
  look(`every store broadcast (${frames.length})`, frames.join('\n'));
  look(`every audit row (${audits.length})`, audits.join('\n'));
  for (const f of files) look(`file ${path.relative(dataDir, f)}`, fs.readFileSync(f).toString('latin1') + fs.readFileSync(f).toString('utf8'));
  const sent = Buffer.concat(received);
  ok(verdictOf(SECRETS.every((s) => !sent.includes(Buffer.from(s, 'utf8')))), `every byte the viewers were sent (${sent.length} B over ${received.length} connections): no password — the hub never hands it to a browser`);
  ok(answers.length >= 20 && gateOfGuard(frames.some((f) => f.includes('integration-machine-updated'))) && audits.length >= 4 && gateOfGuard(files.some((f) => f.endsWith('integrations.json'))) && verdictOf(logs.some((l) => l.includes('remembered sign-in'))), 'the sinks were live: route answers, store broadcasts, audit rows, the sealed file, the bridge\'s lines');
});

await section('CONTROLS — the census can see', async () => {
  // (a) a planted log line in rememberSignin ⇒ the log sink sees the password
  const accSrc = fs.readFileSync(path.join(repo, 'src/server/desktop-access.js'), 'utf8');
  const anchor = "    signinRefused.delete(hostId); signinUnusable.delete(hostId); clearedMark(hostId);\n    auditSignin(hostId, 'desktop-signin-remember', { ok: true, auth });\n";   // B-e16b: the remember clears the unusable mark too
  ok(verdictOf(accSrc.includes(anchor)), 'the planted-log anchor is in desktop-access.js');
  const leakAcc = MUT.load('src/server/desktop-access.js', editAnchor(accSrc, anchor, "    log.log?.('remembered ' + password);\n" + anchor, "src/server/desktop-access.js"), 'leaklog');
  const lLogs = [];
  const dir2 = path.join(root, 'data-c1'); fs.mkdirSync(dir2, { recursive: true });
  const store2 = IS.create({ dataDir: dir2, env: {}, broadcast: () => { }, log: quiet });
  const acc2 = leakAcc.create({ hosts: { ...hosts, onRemoved: undefined }, install: false, tmpBase: root, integrations: store2, log: { log: (...a) => lLogs.push(a.join(' ')), warn: () => { } }, probeMs: 3000 });
  await acc2.openMachineDesktop(HOST);
  mWin.st.password = PW;
  acc2.rememberSignin(HOST, { password: PW });
  ok(verdictOf(lLogs.some((l) => l.includes(PW))), 'CONTROL: a planted log of the password ⇒ the log sink sees it (§9\'s log leg would be red)');
  // (b) the registry row's password not secret ⇒ the plaintext lands in integrations.json
  const regSrc = fs.readFileSync(path.join(repo, 'src/integration-registry.js'), 'utf8');
  const pwField = "      { key: 'password', label: i18nKey('Password'), secret: true, required: true, placeholder: '',\n        help: i18nKey('Sealed on this VibeSpace server; the hub signs in with it while the vault is unlocked.')";
  ok(verdictOf(regSrc.includes(pwField)), 'the row\'s password field is `secret: true` (the seal\'s one switch)');
  const regCopy = MUT.write('src/integration-registry.js', editAnchor(regSrc, pwField, pwField.replace('secret: true', 'secret: false'), "src/integration-registry.js"), 'plain');
  const isSrc = fs.readFileSync(path.join(repo, 'src/server/integration-store.js'), 'utf8');
  const plainStore = MUT.load('src/server/integration-store.js', editAnchor(isSrc, "require('../integration-registry.js')", `require(${JSON.stringify(regCopy)})`, "src/server/integration-store.js"), 'plain');
  const dir3 = path.join(root, 'data-c2'); fs.mkdirSync(dir3, { recursive: true });
  const store3 = plainStore.create({ dataDir: dir3, env: {}, broadcast: () => { }, log: quiet });
  const acc3 = A.create({ hosts: { ...hosts, onRemoved: undefined }, install: false, tmpBase: root, integrations: store3, log: quiet, probeMs: 3000 });
  await acc3.openMachineDesktop(HOST);
  acc3.rememberSignin(HOST, { password: PW });
  const sealCensus = (dir) => { const t = fs.readFileSync(path.join(dir, 'integrations.json'), 'utf8'); const v = (JSON.parse(t).integrations[`desktop-signin/${HOST}`] || {}).values || {}; return t.includes(PW) || !BOX_CIPHERTEXT_RE.test(String(v.password || '')) ? 'RED' : 'GREEN'; };
  ok(sealCensus(dataDir.replace(/data$/, 'data-c1')) === 'GREEN' && sealCensus(dir3) === 'RED', 'CONTROL: the row\'s password NOT secret ⇒ integrations.json holds the plaintext — the seal census is RED (GREEN on the real row)');
  // (c) a relay that ignores the remembered sign-in ⇒ §3's viewer is asked
  const relaySrc = fs.readFileSync(path.join(repo, 'src/server/stream-relay-rfb.js'), 'utf8');
  const pass1 = '  return (a) => bridgeRfb(a.ws, a.id, a.at, a.viewerId, a.req, a.signIn || null);\n';
  ok(verdictOf(relaySrc.includes(pass1)), 'the relay\'s signIn hand-over line');
  const blindRelay = MUT.write('src/server/stream-relay-rfb.js', editAnchor(relaySrc, pass1, pass1.replace('a.signIn || null', 'null'), "src/server/stream-relay-rfb.js"), 'blind');
  const regsSrc = fs.readFileSync(path.join(repo, 'src/server/stream-relays.js'), 'utf8');
  const regs = MUT.write('src/server/stream-relays.js', editAnchor(regsSrc, "require('./stream-relay-rfb.js')", `require(${JSON.stringify(blindRelay)})`, "src/server/stream-relays.js"), 'blind');
  const dsSrc = fs.readFileSync(path.join(repo, 'src/server/desktop-stream.js'), 'utf8');
  const DSb = MUT.load('src/server/desktop-stream.js', editAnchor(dsSrc, "require('./stream-relays.js')", `require(${JSON.stringify(regs)})`, "src/server/desktop-stream.js"), 'blind');
  await api('POST', '/api/desktop/machine-desktop/signin', { host: HOST, password: PW });
  const real = bridge;
  bridge = DSb.create({ auth: { requestAuthed: () => true }, log: quiet, pingMs: 5000, resolveTarget: (id) => access.machineDesktopTarget(id), forwardPicture: (h, p) => access.forwardPicture(h, p) });
  const vb = await viewer(HOST);
  bridge = real;
  const vr = await viewer(HOST);
  ok(vb.how === 'asked' && vr.how === 'hub', 'CONTROL: a relay that ignores the remembered sign-in ⇒ the viewer is asked [2] (the real one: signed in by the hub)', { blind: vb.how, real: vr.how });
});

await section('§10 the words', async () => {
  const zh = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-zh.js')).href)).default;
  const ja = (await import(pathToFileURL(path.join(repo, 'src/lib/i18n-ja.js')).href)).default;
  const keys = ['Remember this machine’s sign-in', 'The remembered password did not work — type it again', 'The vault is locked — unlock it to sign in automatically', 'Forget sign-in', 'Desktop sign-in remembered…', '{machine}’s sign-in remembered — sealed in the vault', '{machine}’s sign-in forgotten', 'Could not remember the sign-in: {why}',
    '{machine} asks for its VNC password. VibeSpace seals it in the vault and signs in by itself while the vault is unlocked.', '{machine} asks for your Mac user name and password. VibeSpace seals them in the vault and signs in by itself while the vault is unlocked.', 'Desktop sign-in', 'Used by the desktop window of a paired Windows or macOS machine',
    // B-e16b (r7231 (4)): what the dialog says when the remembered sign-in could not be used, why the tick is absent, the chip
    'VibeSpace could not use the remembered sign-in: this machine’s sign-in is not one VibeSpace speaks. Sign in by hand.', 'VibeSpace could not use the remembered sign-in this time: the machine’s sign-in could not be checked. Sign in by hand.',
    'VibeSpace could not use the remembered sign-in this time: the sign-in did not finish in time. Sign in by hand.', 'VibeSpace could not use the remembered sign-in this time: it was busy with other sign-ins. Sign in by hand.',
    'VibeSpace could not use the remembered sign-in this time: the sign-in did not complete. Sign in by hand.', 'VibeSpace cannot sign in to this Mac by itself (its sign-in uses a key longer than VibeSpace speaks), so it does not offer to remember it.',
    'VibeSpace could not use the remembered sign-in: this Mac’s sign-in uses a key longer than VibeSpace speaks. Sign in by hand.', 'VibeSpace sent the remembered sign-in but the machine never answered, so it is not sent again by itself. Sign in by hand.',
    'VibeSpace cannot sign in to this machine by itself (its sign-in is not one VibeSpace speaks), so it does not offer to remember it.', 'VibeSpace cannot sign in to this machine by itself, so the remembered sign-in is not used. Forget it in the machine’s dialog (Apps → the machine).', 'Desktop sign-in remembered, not usable here…',
    'The machine refused the remembered sign-in, so VibeSpace does not use it until you sign in again. Forget it in the machine’s dialog (Apps → the machine).', 'The machine did not answer the remembered sign-in, so VibeSpace does not send it again until you sign in again. Forget it in the machine’s dialog (Apps → the machine).',
    'VibeSpace is not using the remembered sign-in for now: its record of earlier sign-in tries is not read. Sign in by hand.', 'VibeSpace is not using the remembered sign-in for now: its record of earlier sign-in tries is not read.'];
  const missing = keys.filter((k) => !zh[k] || !ja[k]);
  ok(!missing.length, `every new key has zh + ja (${keys.length})`, missing);
  ok(zh['Remember this machine’s sign-in'] === zhSays('Remember this machine’s sign-in') && zh['The remembered password did not work — type it again'] === '上次记住的密码不对，请重输' && zh['The vault is locked — unlock it to sign in automatically'] === '保险库已锁定——先解锁后可自动登录' && zh['Forget sign-in'] === '忘掉登录' && zh['Desktop sign-in remembered…'] === '已记住桌面登录…', 'the brief\'s zh words verbatim: 记住这台机器的登录 · 上次记住的密码不对，请重输 · 保险库已锁定——先解锁后可自动登录 · 忘掉登录; and the line in the machine\'s «…» on Manage agents: 已记住桌面登录…');
});

for (const r of copiesCensus(MUT.files, MUT.dir, repo, { minCopies: 5 })) ok(verdictOf(r.pass), 'tree: ' + r.name, r.pass ? undefined : r.detail);
try { srv.close(); } catch { }
for (const { m } of Object.values(MACHINES)) m.close();
try { access.shutdown(); } catch { }
try { eng.close(); } catch { }
try { fs.rmSync(root, { recursive: true, force: true }); } catch { }
console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
