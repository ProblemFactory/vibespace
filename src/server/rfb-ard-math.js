'use strict';
/**
 * APPLE REMOTE DESKTOP's KEY MATH (lane nl-mounts, B-e16b, 主开发 r7231) — PURE (node builtins only): the machine's
 * Diffie-Hellman bytes JUDGED, and the agreement itself. The judge runs on the hub's loop BEFORE anything else (it is a few
 * comparisons); the agreement runs ONLY in src/server/rfb-ard-worker.js (a worker thread: its two exponentiations never
 * hold the hub's loop — a 1024-byte prime cost 0.8 s a connection when they did, verify r1 of lane desktop-vnc-remember).
 * The math is byte-for-byte what noVNC 1.7 does (core/rfb.js, ARD): x random in [2, p−2], our public value g^x mod p, the
 * shared secret y^x mod p, each left-padded to the key length. No name and no password ever reach this file.
 */
const crypto = require('crypto');

/** THE BOUND on the key length the hub speaks (bytes): 1024 = twice a current Mac's 512, so a machine one step up still signs
 *  in; it is RFC 3526's largest group (8192 bits, modp18). Past it nothing is read further: «a form the hub does not speak». */
const ARD_MAX_KEY = 1024;

const big = (b) => { const h = Buffer.from(b).toString('hex'); return h ? BigInt('0x' + h) : 0n; };
/** n → exactly `len` bytes, big-endian (left-padded; a longer value keeps its low `len` bytes — never one here: n < p) */
function bytesOf(n, len) {
  let h = n.toString(16); if (h.length % 2) h = '0' + h;
  const b = Buffer.from(h, 'hex');
  return b.length >= len ? b.subarray(b.length - len) : Buffer.concat([Buffer.alloc(len - b.length), b]);
}
function modPow(base, exp, mod) { let r = 1n, b = base % mod, e = exp; while (e > 0n) { if (e & 1n) r = (r * b) % mod; e >>= 1n; b = (b * b) % mod; } return r; }

/** THE MACHINE's BYTES JUDGED (r7231 (2): a device input, BEFORE any math): `{ generator, prime, serverKey }` (Buffers) →
 *  null = usable | { kind, why } — `key` a key length the hub does not speak (past its bound), `bytes` a value no agreement
 *  can use: a key length of 0, a prime that is zero, one, even or below 5, a generator or a public value of 0, 1 or not below
 *  the prime (the public value also not p − 1: its secret would be 1 or p − 1). Never throws. */
function ardJudge(x) {
  const prime = x && x.prime, generator = x && x.generator, serverKey = x && x.serverKey;
  if (!Buffer.isBuffer(prime) || !Buffer.isBuffer(generator) || !Buffer.isBuffer(serverKey)) return { kind: 'bytes', why: 'the machine sent no Apple Remote Desktop key values' };
  const len = prime.length;
  if (!len) return { kind: 'bytes', why: 'the machine sent an Apple Remote Desktop key length of 0' };
  if (len > ARD_MAX_KEY) return { kind: 'key', why: `the machine's Apple Remote Desktop key length ${len} is past the ${ARD_MAX_KEY} bytes the hub speaks` };
  if (serverKey.length !== len) return { kind: 'bytes', why: 'the machine\'s public value is not as long as its prime' };
  const p = big(prime), g = big(generator), y = big(serverKey);
  if (p === 0n || p === 1n) return { kind: 'bytes', why: 'the machine\'s Diffie-Hellman prime is zero or one' };
  if ((p & 1n) === 0n) return { kind: 'bytes', why: 'the machine\'s Diffie-Hellman prime is even' };
  if (p < 5n) return { kind: 'bytes', why: 'the machine\'s Diffie-Hellman prime is too small to agree a key on' };
  if (g < 2n || g >= p) return { kind: 'bytes', why: 'the machine\'s Diffie-Hellman generator is 0, 1 or not below its prime' };
  if (y < 2n || y >= p - 1n) return { kind: 'bytes', why: 'the machine\'s public value is 0, 1, its prime − 1 or not below its prime' };
  return null;
}

/** THE AGREEMENT (the worker's — never the hub's loop): judged bytes → { pub, shared }, each exactly the key length (a shared
 *  number shorter than the key is LEFT-PADDED, as the machine pads it). `exp` = a fixed exponent for a suite's leg only (r7286 (3):
 *  the short shared number every run); the worker never passes one. */
function ardAgree({ generator, prime, serverKey }, { exp = null } = {}) {
  const len = prime.length, p = big(prime), g = big(generator);
  const x = exp != null ? BigInt(exp) : (big(crypto.randomBytes(len)) % (p - 3n)) + 2n;
  return { pub: bytesOf(modPow(g, x, p), len), shared: bytesOf(modPow(big(serverKey), x, p), len) };
}

module.exports = { ARD_MAX_KEY, ardJudge, ardAgree, big, bytesOf, modPow };
