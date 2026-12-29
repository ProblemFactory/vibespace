#!/usr/bin/env node
// PICTURE PATH noDelay — the fast unit of lane picture-path-nodelay (2026-10-12). The hub's own hop of a paired
// machine's picture: the bridge's RFB relay CONNECTS to the hub forward (src/server/stream-relay-rfb.js), the forward
// ACCEPTS it (src/server/desktop-access.js openForward) and pipes it into the device link. Its place is a socket file, where
// no small write ever waits — but the same accept serves a loopback port (RemoteApp's) and the same relay dials one (a picture
// from before the file), so both ends must be noDelay (a key's release waited ~40 ms behind its press for the delayed ACK — test-picture-path-nagle
// measures it through a real daemon). The REAL bridge + the REAL forward over a fake device whose tcpForward echoes;
// a spy on net.Socket#setNoDelay names the sockets it was called on. CONTROL: a copy of desktop-access.js without its
// call ⇒ the accept assertion turns false (the spy tells the two apart). The daemon's tcp-connect is the census
// (test-architecture §90) and the heavy suite's bundle check.
import { scratchDir } from './scratch.mjs';
import path from 'node:path';
import net from 'node:net';
import http from 'node:http';
import { createRequire } from 'node:module';
import { mutantCopies } from './mutant-copy.mjs';
import { verdictOf, gateOf } from './lib/check.mjs';
const require = createRequire(import.meta.url);
const REPO = path.resolve(new URL('..', import.meta.url).pathname);
const WebSocket = require('ws');
const ACC = require(path.join(REPO, 'src/server/desktop-access.js'));
const S = require(path.join(REPO, 'src/server/desktop-stream.js'));
const fs = require('fs');

let pass = 0, fail = 0;
const ok = (c, n, d) => { if (typeof c !== 'boolean') throw new TypeError(`ok: its condition is a ${typeof c}, not a boolean — the arguments are swapped, or a value stands where a comparison belongs`); if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; console.error('  ✗ ' + n + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
// B-0d3e: a red control's product edit, its anchor judged BY NAME — any count but one (for 'all' / 'join' / 'first' or a /g
// anchor: none) is a red row of this suite's own check naming the anchor and the file; the copy is then built as before (nothing
// crashes). 'first' = an anchor the product holds more than once today: the first one is patched, as it always was
function editAnchor(text, from, to, file, mode = 'one') {
  const t = String(text), re = from instanceof RegExp, many = mode !== 'one' || (re && from.global);
  const n = re ? [...t.matchAll(new RegExp(from.source, from.flags.replace(/[gy]/g, '') + 'g'))].length : t.split(String(from)).length - 1;
  if (many ? n === 0 : n !== 1) { const shown = re ? String(from) : JSON.stringify(String(from)).slice(0, 100); ok(false, `ANCHOR (${file}): ${shown} — found ${n} times, ${many ? 'at least one' : 'one'} meant: the copy is not the control it says`); }
  return mode === 'join' ? t.split(from).join(to) : mode === 'all' ? t.replaceAll(from, to) : t.replace(from, to);
}
const quiet = { log() { }, warn() { } };
const ROOT = scratchDir('picnodelay');
process.on('exit', () => { try { fs.rmSync(ROOT, { recursive: true, force: true }); } catch { /* gone */ } });

const calls = [];
const real = net.Socket.prototype.setNoDelay;
net.Socket.prototype.setNoDelay = function (on) { calls.push({ sock: this, on }); return real.call(this, on); };

/** viewer → the real bridge → the forward of `A` → a fake device echo; answers the forward's port and the spy's view. */
async function run(A) {
  calls.length = 0;
  const handle = () => { const h = { onData: null, onClose: null, write: (b) => setImmediate(() => h.onData && h.onData(b)), close: () => { } }; return h; };
  const dm = { desktopServe: async () => ({}), tcpForward: async () => handle() }; // desktopServe: the forward asks for a desktop-capable handle
  const hosts = { get: (h) => (h === 'dev-x' ? { id: h } : null), isLocal: () => false, deviceBounded: async () => dm };
  const acc = A.create({ hosts, install: false, log: quiet, env: () => ({ TMPDIR: ROOT }) });
  const bridge = S.create({ auth: { requestAuthed: () => true }, resolveTarget: () => ({ kind: 'rfb', port: 5900, hostId: 'dev-x' }), forwardPicture: (h, p) => acc.forwardPicture(h, p), log: quiet });
  const srv = http.createServer((q, r) => { r.writeHead(404); r.end(); });
  srv.on('upgrade', (req, sock, head) => bridge.handleUpgrade(req, sock, head, S.upgradeId(new URL(req.url, 'http://x').pathname)));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const ws = new WebSocket(`ws://127.0.0.1:${srv.address().port}${S.streamPath('pn-unit')}`, ['binary']);
  let got = 0;
  const echoed = new Promise((r) => { ws.on('message', (m) => { got += m.length; if (got >= 12) r(true); }); setTimeout(() => r(false), 5000); });
  await new Promise((r) => { ws.once('open', r); ws.once('error', r); });
  ws.send(Buffer.from('RFB 003.008\n'));
  const back = await echoed;
  const fp = acc.forwards().length;
  const atFile = (s) => s.remoteAddress === undefined && s.localPort === undefined;   // the viewer's own hop is a TCP socket of this machine; the forward's two ends are the file's
  const on = (pick) => calls.some((c) => c.on === true && pick(c.sock));
  const res = {
    back, fp,
    relay: on((s) => atFile(s) && !s.server),
    accept: on((s) => atFile(s) && !!s.server),
  };
  ws.close(); acc.shutdown(); srv.close();
  return res;
}

console.log('§1 both ends of the hub hop are noDelay');
const r = await run(ACC);
ok(gateOf(r.back) && r.fp === 1, 'a viewer\'s bytes went through the bridge and the hub\'s one forward, at a socket file, to the device and back', r);
ok(verdictOf(r.relay), 'the bridge\'s RFB relay set noDelay on its connect to the forward (stream-relay-rfb.js)');
ok(verdictOf(r.accept), 'the hub forward set noDelay on the socket it accepted (desktop-access.js openForward)');

console.log('§2 CONTROL: the forward without its call');
const LINE = /\n[ \t]*sock\.setNoDelay\(true\);[^\n]*/;
const src = fs.readFileSync(path.join(REPO, 'src/server/desktop-access.js'), 'utf8');
ok(verdictOf(LINE.test(src)), 'desktop-access.js carries the accept\'s call (the control removes exactly it)');
const M = mutantCopies('picnodelay', REPO).load('src/server/desktop-access.js', editAnchor(src, LINE, '', "src/server/desktop-access.js"), 'bare');
const c = await run(M);
ok(gateOf(c.back) && gateOf(c.relay) && !c.accept, 'the copy still forwards, the relay\'s call still shows — and the accept\'s is gone: the spy tells them apart', c);

console.log(fail ? `\n${fail} FAILED (${pass} passed)` : `\nALL PASS (${pass})`);
process.exit(fail ? 1 : 0);
