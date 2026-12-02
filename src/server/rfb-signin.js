'use strict';
/**
 * THE HUB SIGNS IN (lane desktop-vnc-remember, owner 2026-10-19 「现在远程桌面密码能保留了吧 就存到 vault 里？」).
 *
 * A paired Windows / macOS machine's desktop sign-in — the Mac user's name + password (Apple Remote Desktop, RFB security
 * type 30) or the VNC password (type 2, or TightVNC's type 16 with its VNC sub-auth) — can be REMEMBERED per machine: the sealed integration row `desktop-signin/<hostId>` (src/integration-registry.js; the
 * store's key is the vault's). The page is never handed it back. The ONE picture bridge's RFB relay
 * (src/server/stream-relay-rfb.js) runs THIS gate on the upstream socket of a window's connection before a byte reaches the
 * browser: it answers the machine's handshake with the remembered sign-in and, once the machine took it, shows the browser a
 * server that asks nothing (security type None) and steps out of the way — every later byte is the plain relay's. A refused
 * or unusable sign-in shows the browser NOTHING: the relay drops that connection and relays a fresh one plain, so the
 * person signs in exactly as before (the dialog says the remembered one was refused — src/lib/machine-desktop.js).
 *
 * The crypto is byte-for-byte noVNC 1.7's (core/rfb.js — scripts/test-desktop-signin.mjs checks it against noVNC's own DES):
 *   · VNC auth: DES over the 16-byte challenge, the key = the password's first 8 characters (their low bytes, zero-padded)
 *     with each byte's bits REVERSED (the RFB quirk noVNC's DES spells inside its key schedule). OpenSSL 3's default
 *     provider has no single DES, so DES-EDE3 with K‖K‖K — which IS single DES.
 *   · ARD: Diffie-Hellman over the machine's own generator + prime (BigInt — no OpenSSL parameter checks), MD5(the shared
 *     secret, left-padded to the key length) = an AES-128-ECB key over 128 bytes: the name at 0, the password at 64, each
 *     UTF-8, at most 63 bytes, NUL-terminated, the rest random; then the client's public key.
 *     B-e16b (lane nl-mounts, 主开发 r7231 — the owner's own report: a Mac's remembered sign-in was NEVER used): a current Mac
 *     offers a 512-byte key and the gate refused every key past 256 bytes, so every connection fell back to the dialog. The
 *     hub now speaks key lengths up to ARD_MAX_KEY (1024 — src/server/rfb-ard-math.js says why), and the two exponentiations
 *     NEVER run on the hub's loop: the machine's bytes are JUDGED here first (a device input — src/server/rfb-ard-math.js
 *     ardJudge), then ONE worker per handshake (src/server/rfb-ard-worker.js; at most ARD_IN_FLIGHT at once, the rest wait their
 *     turn, ARD_BOUND_MS from the ask) agrees the key from the machine's PUBLIC values only. The name and the password never
 *     leave this thread: the sealing (MD5 → AES) is the loop's, microseconds, and every buffer that held them is zeroed.
 * A sign-in that asks for a name + password some other way (UltraVNC's MSLogonII 113, VeNCrypt 19 — its Plain subtype is a
 * u32 inside VeNCrypt, never a top-level type, and its usual subtypes ride TLS) is NOT spoken here: nothing is offered there.
 * Never a password in an error, a log line or a verdict: the gate's verdicts carry a code and the machine's own reason.
 */
const crypto = require('crypto');
const path = require('path');
const D = require('../desktop-display.js');
const M = require('./rfb-ard-math.js');

/** The kinds a remembered row is (its `auth` field). */
const AUTHS = Object.freeze(['ard', 'vnc']);
/** The RFB security types the HUB speaks for a row of each kind, in its order of preference. */
const HUB_TYPES = Object.freeze({ ard: Object.freeze([30]), vnc: Object.freeze([2, 16]) });
/** The row kind for the security type the viewer signed in with (the probe's `type` — the first one noVNC speaks in the
 *  machine's order). null = a type the hub cannot speak itself (MSLogonII, VeNCrypt, RA2ne, XVP, None): nothing is offered. */
function rowAuthOf(type) { return type === 30 ? 'ard' : type === 2 || type === 16 ? 'vnc' : null; }
/** Does a row of kind `auth` carry a user name (ARD) — a VNC password has none? */
const NAMES_USER = Object.freeze({ ard: true, vnc: false });
const namesUser = (auth) => Object.hasOwn(NAMES_USER, auth) && NAMES_USER[auth] === true;
/** The type the hub answers a machine offering `types` with, for a row of kind `auth` — null = none it speaks. */
function pickType(auth, types) {
  const want = Object.hasOwn(HUB_TYPES, auth) ? HUB_TYPES[auth] : [];
  const have = Array.isArray(types) ? types : [];
  const t = want.find((x) => have.includes(x));
  return t === undefined ? null : t;
}

const REV = Buffer.from(Array.from({ length: 256 }, (_, b) => { let r = 0; for (let i = 0; i < 8; i++) if (b & (1 << i)) r |= 0x80 >> i; return r; }));
/** VNC auth: the 16-byte answer to the machine's 16-byte challenge. */
function vncResponse(password, challenge) {
  const s = String(password), k = Buffer.alloc(8);
  for (let i = 0; i < 8 && i < s.length; i++) k[i] = REV[s.charCodeAt(i) & 0xff];
  const key = Buffer.concat([k, k, k]);
  try {
    const c = crypto.createCipheriv('des-ede3-ecb', key, null);
    c.setAutoPadding(false);
    return Buffer.concat([c.update(Buffer.from(challenge).subarray(0, 16)), c.final()]);
  } finally { k.fill(0); key.fill(0); }
}

// ── THE KEY AGREEMENT's WORKERS (B-e16b, r7231 (1)) ──
/** At most this many ARD agreements run at once (one worker each); the next ones wait their turn — within their bound. */
const ARD_IN_FLIGHT = 2;
/** One agreement's bound, from its ask (its wait for a turn included): past it the worker is ended and the sign-in is
 *  «unusable» (the person signs in by hand this time). The bound's own key length took ~1 s of the worker in the suite. */
const ARD_BOUND_MS = 10000;
/** At most this many asks wait for a turn; one more is «unusable» at once (busy) — never an unbounded queue. */
const ARD_QUEUE = 8;
let ardWorkerFile = null;   // a suite's seam (setArdWorkerFile): null = src/server/rfb-ard-worker.js
const pool = { live: 0, queue: [], started: 0, maxLive: 0, asked: 0 };
const WT = () => require('worker_threads');
const WM = () => require('../worker-memory.js');
/** a suite's seam: the worker script the pool starts (null = the shipped one) */
function setArdWorkerFile(f) { ardWorkerFile = f || null; }
/** the pool's counts (no value of any key): live now, started ever, the most at once, asks ever, waiting now */
function ardPool() { return { live: pool.live, started: pool.started, maxLive: pool.maxLive, asked: pool.asked, waiting: pool.queue.length, inFlight: ARD_IN_FLIGHT, boundMs: ARD_BOUND_MS, maxKey: M.ARD_MAX_KEY }; }
const ownBytes = (b) => { const u = new Uint8Array(b.length); u.set(b); return u; };   // its own ArrayBuffer: transferred whole, never a pool slice
/** THE AGREEMENT, OFF THE LOOP: the machine's JUDGED public values `{ generator, prime, serverKey }` → Promise<{ pub, shared }
 *  (Buffers of the key length; the caller zeroes `shared`) | { bad: { kind, why } }> — never rejects. */
function ardKeys(bytes, { boundMs = ARD_BOUND_MS } = {}) {
  pool.asked++;
  let cancel = () => { };
  const p = new Promise((resolve) => {
    const bad = M.ardJudge(bytes);
    if (bad) { resolve({ bad }); return; }   // judged before anything starts: no worker for bytes no agreement can use
    if (pool.queue.length >= ARD_QUEUE) { resolve({ bad: { kind: 'busy', why: `the hub is already working out ${ARD_IN_FLIGHT + ARD_QUEUE} Apple Remote Desktop sign-ins` } }); return; }
    const job = { bytes, resolve, done: false, w: null, counted: false, timer: null };
    job.timer = setTimeout(() => ardFinish(job, { bad: { kind: 'time', why: `the hub's key agreement did not finish within ${boundMs < 1000 ? `${boundMs} ms` : `${Math.round(boundMs / 1000)} s`}` } }), boundMs);
    job.timer.unref?.();
    cancel = () => ardFinish(job, { bad: { kind: 'other', why: 'the sign-in ended before the key agreement did' } });   // its gate ended (a close, its bound): the worker and its turn are freed now
    pool.queue.push(job);
    ardPump();
  });
  p.cancel = () => cancel();
  return p;
}
function ardPump() {
  while (pool.live < ARD_IN_FLIGHT && pool.queue.length) {
    const job = pool.queue.shift();
    if (!job.done) ardStart(job);
  }
}
function ardStart(job) {
  let w;
  try { const { Worker } = WT(); w = new Worker(ardWorkerFile || path.join(__dirname, 'rfb-ard-worker.js'), { env: {} }); }   // r7286 (4): an empty environment of its own — it reads none
  catch { ardFinish(job, { bad: { kind: 'other', why: 'the hub could not start its key agreement' } }); return; }
  try { WM().trackWorker('rfb-ard', w); } catch { /* the census's own */ }
  job.w = w; job.counted = true;
  pool.live++; pool.started++; if (pool.live > pool.maxLive) pool.maxLive = pool.live;
  w.unref?.();   // never holds the hub's exit
  w.on('message', (msg) => {
    if (msg && msg.ev === 'memory') return;   // the memory census's answer, not ours
    if (!msg || msg.type !== 'done') return;
    if (msg.bad) { ardFinish(job, { bad: { kind: String(msg.bad.kind || 'other'), why: String(msg.bad.why || 'the hub\'s key agreement failed') } }); return; }
    const len = job.bytes.prime.length;
    const pub = msg.pub ? Buffer.from(msg.pub.buffer || msg.pub) : null, shared = msg.shared ? Buffer.from(msg.shared.buffer || msg.shared) : null;
    if (!pub || !shared || pub.length !== len || shared.length !== len) { if (shared) shared.fill(0); ardFinish(job, { bad: { kind: 'other', why: 'the hub\'s key agreement answered out of shape' } }); return; }
    ardFinish(job, { pub, shared });
  });
  w.on('error', () => ardFinish(job, { bad: { kind: 'other', why: 'the hub\'s key agreement failed' } }));
  w.on('exit', () => { if (job.counted) { job.counted = false; pool.live--; ardPump(); } ardFinish(job, { bad: { kind: 'other', why: 'the hub\'s key agreement ended without an answer' } }); });
  const g = ownBytes(job.bytes.generator), p = ownBytes(job.bytes.prime), y = ownBytes(job.bytes.serverKey);
  try { w.postMessage({ type: 'dh', g, p, y }, [g.buffer, p.buffer, y.buffer]); } catch { ardFinish(job, { bad: { kind: 'other', why: 'the machine\'s key values could not be handed over' } }); }
}
/** ONE answer per ask: the first wins (a late one's secret is zeroed); its worker is ended and its turn handed on */
function ardFinish(job, r) {
  if (job.done) { if (r && r.shared) r.shared.fill(0); return; }
  job.done = true;
  clearTimeout(job.timer);
  const i = pool.queue.indexOf(job); if (i >= 0) pool.queue.splice(i, 1);
  const w = job.w; job.w = null;
  if (w) { try { w.terminate(); } catch { /* gone */ } }
  if (job.counted) { job.counted = false; pool.live--; ardPump(); }
  job.resolve(r);
}
/** THE SEALING, on the loop (microseconds): the agreement's `{ pub, shared }` + the name + the password → the 128 encrypted
 *  credential bytes + our public value. Zeroes the shared secret, its key and every buffer that held the name or password. */
function ardSeal({ pub, shared }, username, password) {
  const key = crypto.createHash('md5').update(shared).digest();
  const creds = crypto.randomBytes(128);
  const u = Buffer.from(String(username || ''), 'utf8'), pw = Buffer.from(String(password), 'utf8');
  const uCut = u.subarray(0, 63), pwCut = pw.subarray(0, 63);
  uCut.copy(creds, 0); creds[uCut.length] = 0; pwCut.copy(creds, 64); creds[64 + pwCut.length] = 0;
  try {
    const c = crypto.createCipheriv('aes-128-ecb', key, null);
    c.setAutoPadding(false);
    return Buffer.concat([c.update(creds), c.final(), pub]);
  } finally { creds.fill(0); key.fill(0); shared.fill(0); pw.fill(0); u.fill(0); }
}
/** ARD's whole answer (the suites' road; the gate runs the same two steps): → Promise<Buffer> | rejects { code: 'unusable', kind, why } */
async function ardResponse(bytes, username, password, opts = {}) {
  const r = await ardKeys(bytes, opts);
  if (r.bad) throw Object.assign(new Error(r.bad.why), { code: 'unusable', kind: r.bad.kind });
  return ardSeal(r, username, password);
}
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n >>> 0); return b; };
const printable = (b) => Buffer.from(b).subarray(0, 200).toString('latin1').replace(/[^ -~]/g, '?');

/**
 * THE GATE over ONE upstream connection. `creds` = { auth, username?, password } — the sealed row, opened for this one
 * connection (the gate drops its reference at its verdict). `toServer(buf)` / `toBrowser(buf)` write; `onEnd(verdict)` is
 * called ONCE: `{ ok: true, type }` — the machine took the sign-in (the browser is being shown a server that asks nothing;
 * `done` turns true once the browser answered it, and from then on every byte is the relay's) | `{ ok: false, code, why }`
 * — `refused` (the machine said no: the password changed there) or `unusable` (an RFB 3.3 server, a refusal before any
 * sign-in, no type the row speaks, a protocol surprise, silence past `boundMs`, the connection closed) — the browser has
 * seen nothing. → { fromServer(buf), fromBrowser(buf), abort(why), get done(), get ended() }
 */
/** What the gate holds of the machine's bytes before the sign-in ends (B-e16b r7231 (2): nothing a machine sends grows the
 *  hub's memory): a sign-in needs at most 4 + 2 × ARD_MAX_KEY + a refusal's 200 — far below this. */
const GATE_MAX_BYTES = 64 * 1024;
function signInGate(creds, { toServer, toBrowser, onEnd, boundMs = 20000, ardBoundMs = ARD_BOUND_MS, beforeSend = null } = {}) {
  let c = creds;
  let sbuf = Buffer.alloc(0), bbuf = Buffer.alloc(0);
  let phase = 'version', minor = 8, type = null, ended = false, done = false;
  // B-e16b (r7231 (5)): `sent` — the credentials went to the machine. From then on an end without the machine's answer (its bound,
  // a close) is `unanswered`: the machine may have counted it as a failure, so the hub never sends that row again by itself
  let sent = false, ardWait = null;
  const arm = () => { const t = setTimeout(() => unusable(`the machine did not finish the sign-in within ${Math.round(boundMs / 1000)} s`, 'time'), boundMs); t.unref?.(); return t; };
  let timer = arm();
  function end(v) {
    if (ended) return;
    ended = true; clearTimeout(timer); c = null;
    if (ardWait) { try { ardWait.cancel(); } catch { } ardWait = null; }   // its key agreement freed at once (a worker and a turn)
    try { onEnd(v); } catch { /* the relay's own */ }
  }
  /** the credentials go to the machine: marked, and the machine gets its whole bound from here to answer. B-e16b's follow (主开发
   *  r7427 (1)): `beforeSend()` → a promise of true once the row's «sent, not yet answered» mark has LANDED on disk; anything else ⇒
   *  NOTHING is sent (the dialog asks) — a hub that dies inside the wait starts with the mark and never sends that row again by
   *  itself. Its wait runs under the same bound; the machine's bytes queue meanwhile (phase mark-wait) */
  const go = (b) => { sent = true; clearTimeout(timer); timer = arm(); toServer(b); phase = 'result'; server(); };
  const sendCreds = (b) => {
    if (typeof beforeSend !== 'function') { go(b); return; }
    phase = 'mark-wait';
    let p; try { p = Promise.resolve(beforeSend()); } catch { p = Promise.resolve(false); }
    p.then((landed) => { if (ended) { b.fill(0); return; } if (landed !== true) { b.fill(0); unusable('the sign-in could not be noted as sent before it left — nothing was sent', 'other'); return; } go(b); },
      () => { if (!ended) unusable('the sign-in could not be noted as sent before it left — nothing was sent', 'other'); });
  };
  const take = (n) => { if (sbuf.length < n) return null; const b = sbuf.subarray(0, n); sbuf = sbuf.subarray(n); return b; };
  const peek = (n) => (sbuf.length < n ? null : sbuf.subarray(0, n));
  // B-e16b r7231 (4): every «unusable» names its KIND — `form` (a sign-in the hub does not speak: an RFB 3.3 server, no type the row
  // speaks), `key` (an ARD key past the hub's bound), `bytes` (values no sign-in can use), `time`, `busy`, `unanswered` (the
  // credentials went out, no answer), `other` — the page words it, never `why`
  const unusable = (why, kind = 'other') => end(sent ? { ok: false, code: 'unusable', kind: 'unanswered', sent: true, why: `the machine never answered the sign-in the hub sent (${why})` } : { ok: false, code: 'unusable', kind, why });
  function server() {
    for (;;) {
      if (ended || phase.startsWith('browser')) return;
      if (phase === 'version') {
        const b = take(12); if (!b) return;
        const m = /^RFB (\d{3}\.\d{3})\n$/.exec(b.toString('latin1'));
        const v = m ? D.RFB_VERSIONS[m[1]] : null;
        if (!v) return unusable(m ? `RFB ${m[1]} is not a version the viewer speaks` : 'the machine did not greet as a VNC (RFB) server', 'form');
        if (v === '003.003') return unusable('an RFB 3.3 server picks the sign-in itself — the hub does not answer one', 'form');
        minor = v === '003.007' ? 7 : 8;
        toServer(Buffer.from(`RFB ${v}\n`, 'latin1'));
        phase = 'types';
      } else if (phase === 'types') {
        const h = peek(1); if (!h) return;
        const n = h[0];
        if (n === 0) {
          const l = peek(5); if (!l) return;
          const len = l.readUInt32BE(1);
          if (sbuf.length < 5 + Math.min(len, 200)) return;
          return unusable(`the machine refused before any sign-in: ${printable(sbuf.subarray(5, 5 + Math.min(len, 200))) || 'no reason given'}`);
        }
        const b = take(1 + n); if (!b) return;
        const types = [...b.subarray(1)];
        type = pickType(c.auth, types);
        if (type === null) return unusable(`the machine no longer offers a sign-in the remembered one speaks (it offers ${types.join(', ')})`, 'form');
        toServer(Buffer.from([type]));
        phase = type === 30 ? 'ard' : type === 16 ? 'tight' : 'challenge';
      } else if (phase === 'challenge') {
        const ch = take(16); if (!ch) return;
        sendCreds(vncResponse(c.password, ch));
        return;
      } else if (phase === 'ard') {
        const h = peek(4); if (!h) return;
        const keyLen = h.readUInt16BE(2);
        // B-e16b (r7231 (1)/(2)): the length is judged BEFORE anything more is read — 0 is no key, past ARD_MAX_KEY a form the
        // hub does not speak (said, and known: no tick); then the values are judged (rfb-ard-math ardJudge) and the agreement
        // runs in a worker — the loop waits for nothing (phase ard-wait: the machine's next bytes queue until it answers)
        if (!keyLen) return unusable('the machine sent an Apple Remote Desktop key length of 0', 'bytes');
        if (keyLen > M.ARD_MAX_KEY) return unusable(`the machine's Apple Remote Desktop key length ${keyLen} is past the ${M.ARD_MAX_KEY} bytes the hub speaks`, 'key');
        const b = take(4 + 2 * keyLen); if (!b) return;
        const bytes = { generator: Buffer.from(b.subarray(0, 2)), prime: Buffer.from(b.subarray(4, 4 + keyLen)), serverKey: Buffer.from(b.subarray(4 + keyLen)) };
        const bad = M.ardJudge(bytes);
        if (bad) return unusable(bad.why, bad.kind);
        phase = 'ard-wait';
        ardWait = ardKeys(bytes, { boundMs: ardBoundMs });
        ardWait.then((r) => {
          ardWait = null;
          if (ended || !c) { if (r && r.shared) r.shared.fill(0); return; }   // ended meanwhile (the bound, a close): nothing is sent
          if (r.bad) { unusable(r.bad.why, r.bad.kind); return; }
          let out = null;
          try { out = ardSeal(r, c.username, c.password); } catch { if (r.shared) r.shared.fill(0); unusable('the Apple Remote Desktop exchange failed'); return; }
          sendCreds(out);   // (its result phase, and what the machine sent meanwhile, are read once it left)
        }).catch(() => unusable('the Apple Remote Desktop exchange failed'));
        return;
      } else if (phase === 'tight') {
        const h = peek(4); if (!h) return;
        const n = h.readUInt32BE(0);
        if (n > 64) return unusable(`TightVNC announced ${n} tunnels`, 'bytes');
        if (!take(4 + 16 * n)) { return; }
        if (n > 0) toServer(u32(0)); // TGHT NOTUNNEL
        phase = 'tight-auth';
      } else if (phase === 'tight-auth') {
        const h = peek(4); if (!h) return;
        const n = h.readUInt32BE(0);
        if (n > 64) return unusable(`TightVNC announced ${n} sign-in kinds`, 'bytes');
        const b = take(4 + 16 * n); if (!b) return;
        if (n === 0) { phase = 'result'; continue; }
        let code = null;
        for (let i = 0; i < n; i++) { const e = b.subarray(4 + 16 * i, 20 + 16 * i); if (e.subarray(4, 16).toString('latin1') === 'STDVVNCAUTH_') code = e.readUInt32BE(0); }
        if (code === null) return unusable('TightVNC offers no VNC-password sign-in', 'form');
        toServer(u32(code));
        phase = 'challenge';
      } else if (phase === 'result') {
        const h = peek(4); if (!h) return;
        const status = h.readUInt32BE(0);
        if (status === 0) { take(4); return accepted(); }
        if (minor < 8) { take(4); return end({ ok: false, code: 'refused', why: 'wrong name or password' }); }
        const l = peek(8); if (!l) return;
        const len = l.readUInt32BE(4);
        if (sbuf.length < 8 + Math.min(len, 200)) return;
        return end({ ok: false, code: 'refused', why: printable(sbuf.subarray(8, 8 + Math.min(len, 200))) || 'wrong name or password' });
      } else return;
    }
  }
  /** The machine took it: the browser now meets a server that asks nothing (RFB 3.8, one type: None, SecurityResult OK). */
  function accepted() {
    phase = 'browser-version';
    end({ ok: true, type });
    toBrowser(Buffer.from('RFB 003.008\n', 'latin1'));
    browser();
  }
  function browser() {
    for (;;) {
      if (done) return;
      if (phase === 'browser-version') {
        if (bbuf.length < 12) return;
        bbuf = bbuf.subarray(12);
        toBrowser(Buffer.from([1, 1]));
        phase = 'browser-type';
      } else if (phase === 'browser-type') {
        if (bbuf.length < 1) return;
        bbuf = bbuf.subarray(1);
        toBrowser(u32(0));
        done = true;
        const rest = bbuf; bbuf = Buffer.alloc(0);
        if (rest.length) toServer(rest);                 // the browser's ClientInit (and anything after it)
        const early = sbuf; sbuf = Buffer.alloc(0);
        if (early.length) toBrowser(early);              // nothing is expected before the ClientInit — passed on if it came
        return;
      } else return;
    }
  }
  return {
    // → false = the machine sent more than a sign-in needs: the relay closes that upstream (also after the sign-in was taken and
    // before the browser answered — B-e16b's read: the cap holds until `done`, never only until the verdict)
    fromServer(d) {
      if (done) return true;
      sbuf = Buffer.concat([sbuf, Buffer.from(d)]);
      if (sbuf.length > GATE_MAX_BYTES) { const n = sbuf.length; sbuf = Buffer.alloc(0); if (!ended) unusable(`the machine sent more than a sign-in needs (${n} bytes)`, 'bytes'); return false; }
      if (!ended && phase !== 'ard-wait') server();
      return true;
    },
    fromBrowser(d) { if (done) return; bbuf = Buffer.concat([bbuf, Buffer.from(d)]); if (phase.startsWith('browser')) browser(); },
    abort(why) { unusable(String(why || 'the sign-in was cut short')); },
    get done() { return done; },
    get ended() { return ended; },
  };
}

module.exports = { AUTHS, HUB_TYPES, ARD_IN_FLIGHT, ARD_BOUND_MS, ARD_QUEUE, GATE_MAX_BYTES, ARD_MAX_KEY: M.ARD_MAX_KEY, rowAuthOf, pickType, namesUser, vncResponse, ardKeys, ardSeal, ardResponse, ardPool, setArdWorkerFile, signInGate };
